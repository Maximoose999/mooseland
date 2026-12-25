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

export const getGeopoliticalEvents = createServerFn({ method: "POST" })
  .validator(z.object({ force: z.boolean().optional() }).optional())
  .handler(async ({ data, context }) => {
    const { loadEvents } = await import("@/lib/briefings.server.js");
    return loadEvents(context.getBase44().asServiceRole, data?.force === true);
  });

export const getArbitrageOpportunities = createServerFn({ method: "POST" })
  .validator(z.object({ force: z.boolean().optional() }).optional())
  .handler(async ({ data, context }) => {
    const { loadOpportunities } = await import("@/lib/briefings.server.js");
    return loadOpportunities(context.getBase44().asServiceRole, data?.force === true);
  });

export const getSupplyRoute = createServerFn({ method: "POST" })
  .validator(
    z.object({
      item: z.string().min(1).max(120),
      cheap_where: z.string().max(160).optional(),
      dear_where: z.string().max(160).optional(),
      how: z.string().max(800).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const { planSupplyRoute } = await import("@/lib/logistics.server.js");
    return planSupplyRoute(context.getBase44().asServiceRole, data);
  });

export const getMoreOpportunities = createServerFn({ method: "POST" })
  .validator(
    z.object({ exclude: z.array(z.string().max(140)).max(80).optional() }).optional()
  )
  .handler(async ({ data, context }) => {
    const { loadMoreOpportunities } = await import("@/lib/briefings.server.js");
    const opportunities = await loadMoreOpportunities(
      context.getBase44().asServiceRole,
      data?.exclude ?? [],
      10
    );
    return { opportunities };
  });