import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const PHRASE = "max is so sexy";
const SIGNING_KEY = "222fire::hidden-grove::v1";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12;

async function sign(value) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(SIGNING_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const buffer = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/=+$/, "");
}

async function requireUnlocked(token) {
  if (typeof token !== "string") throw new Error("Locked.");
  const [expires, signature] = token.split(".");
  if (!expires || !signature) throw new Error("Locked.");
  if (Date.now() > Number(expires)) throw new Error("Lock expired. Unlock again.");
  const expected = await sign(expires);
  if (expected !== signature) throw new Error("Locked.");
}

export const listEntries = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const page = await context.getBase44().entities.BlogEntry.list({ sort: "order", limit: 200 });
  return page.items ?? page;
});

export const unlockEdit = createServerFn({ method: "POST" })
  .validator(z.object({ passphrase: z.string().max(200) }))
  .handler(async ({ data }) => {
    if (data.passphrase.trim().toLowerCase() !== PHRASE) {
      return { ok: false, error: "That is not the phrase." };
    }
    const expires = String(Date.now() + TOKEN_TTL_MS);
    return { ok: true, token: `${expires}.${await sign(expires)}` };
  });

export const saveEntry = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string(),
      id: z.string().optional(),
      section: z.enum(["politics", "stories"]),
      title: z.string().min(1).max(200),
      body: z.string().max(20000),
    })
  )
  .handler(async ({ data, context }) => {
    await requireUnlocked(data.token);
    const base44 = context.getBase44().asServiceRole;
    const payload = { section: data.section, title: data.title, body: data.body };
    if (data.id) {
      return base44.entities.BlogEntry.update(data.id, payload);
    }
    const page = await base44.entities.BlogEntry.filter({ section: data.section }, { limit: 200 });
    const siblings = page.items ?? page;
    return base44.entities.BlogEntry.create({ ...payload, order: siblings.length });
  });

export const deleteEntry = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), id: z.string() }))
  .handler(async ({ data, context }) => {
    await requireUnlocked(data.token);
    await context.getBase44().asServiceRole.entities.BlogEntry.delete(data.id);
    return { ok: true };
  });

export const reorderEntries = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), ids: z.array(z.string()).max(200) }))
  .handler(async ({ data, context }) => {
    await requireUnlocked(data.token);
    await context
      .getBase44()
      .asServiceRole.entities.BlogEntry.bulkUpdate(data.ids.map((id, index) => ({ id, order: index })));
    return { ok: true };
  });

const EVENT_CACHE_MS = 1000 * 60 * 20;
const EVENT_MIN_REFRESH_MS = 1000 * 60 * 2;

const EVENT_SCHEMA = {
  type: "object",
  properties: {
    events: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          region: { type: "string" },
          date: { type: "string" },
          summary: { type: "string" },
          gap: { type: "string" },
          outlook: { type: "string" },
          source: { type: "string" },
        },
        required: ["title", "summary", "gap", "outlook"],
      },
    },
  },
  required: ["events"],
};

const EVENT_PROMPT = `You are compiling a short geopolitical briefing on global trade and the direction the world economy is moving, written for readers in their late teens and twenties who want to understand where opportunity is shifting. Use web search to find real, current reporting from the past 7 days.

Return between 6 and 10 events, ordered with the most consequential first. Prefer events that move trade, capital, energy, food, technology, labour or migration between countries, and skip events that are only domestic politics with no wider economic reach.

For each event provide:
- title: a factual headline of at most 90 characters, no clickbait
- region: a short region label such as "Eastern Europe", "Middle East", "East Asia", "Southeast Asia", "Africa", "Latin America", "North America", "Europe" or "South Asia"
- date: the date of the event in YYYY-MM-DD format
- summary: 2 to 3 sentences on what happened and why it matters beyond its own borders, written plainly and neutrally, no opinion and no speculation
- gap: 2 to 3 sentences naming the concrete difference this opens up and who can act on it: a price gap between markets, a tariff or sanctions shift, a currency or wage gap, a new trade route or corridor, a bottleneck in supply, or a rule that just changed. Say which countries, goods, skills or sectors are on each side of the gap. Describe the gap itself, never a specific trade, purchase or investment to make, and never a predicted return.
- outlook: 2 to 3 sentences on where this is heading over the next few years and what it means for someone starting out: which skills, industries, languages or places gain and which lose, what gets cheaper or harder to afford, and what to watch next. Plainly and concretely, no predictions of prices, no financial advice.
- source: the name of the news publication you took it from

Be accurate and sober. Only include events you can verify from reporting, and keep any figure you cite as reported. Leave out anything uncertain. Never invent dates, numbers, sources, or an opportunity that the reporting does not support.`;

function sortEvents(events) {
  return [...events].sort((a, b) => {
    const left = Date.parse(a?.date);
    const right = Date.parse(b?.date);
    if (Number.isNaN(left) && Number.isNaN(right)) return 0;
    if (Number.isNaN(left)) return 1;
    if (Number.isNaN(right)) return -1;
    return right - left;
  });
}

function readEventCache(record) {
  if (!record?.data) return null;
  try {
    const parsed = JSON.parse(record.data);
    return Array.isArray(parsed) && parsed.length ? parsed : null;
  } catch {
    return null;
  }
}

export const getGeopoliticalEvents = createServerFn({ method: "POST" })
  .validator(z.object({ force: z.boolean().optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const stored = await base44.entities.EventFeed.list("-created_date", 1);
    const record = stored[0];
    const cachedRaw = readEventCache(record);
    const cached = cachedRaw ? sortEvents(cachedRaw) : null;
    const age = record ? Date.now() - new Date(record.fetched_at ?? record.created_date).getTime() : Infinity;
    const force = data?.force === true;

    if (cached && age < EVENT_CACHE_MS && (!force || age < EVENT_MIN_REFRESH_MS)) {
      return { events: cached, fetched_at: record.fetched_at ?? record.created_date, cached: true };
    }

    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: EVENT_PROMPT,
        add_context_from_internet: true,
        model: "gemini_3_flash",
        response_json_schema: EVENT_SCHEMA,
      });
      const events = sortEvents(Array.isArray(result?.events) ? result.events.slice(0, 12) : []);
      if (events.length === 0) throw new Error("No events returned.");

      const fetched_at = new Date().toISOString();
      const previous = await base44.entities.EventFeed.list("-created_date", 20);
      for (const item of previous) {
        await base44.entities.EventFeed.delete(item.id);
      }
      await base44.entities.EventFeed.create({ data: JSON.stringify(events), fetched_at });
      return { events, fetched_at, cached: false };
    } catch {
      if (cached) {
        return { events: cached, fetched_at: record.fetched_at ?? record.created_date, cached: true };
      }
      return { error: "Could not load the latest events." };
    }
  });