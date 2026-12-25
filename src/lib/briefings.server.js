// Shared server-only briefing logic: the live geopolitical feed and the
// arbitrage opportunities feed. Both work the same way — a cached snapshot in
// an entity, rebuilt from web reporting when it goes stale.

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

const OPPORTUNITY_SCHEMA = {
  type: "object",
  properties: {
    opportunities: {
      type: "array",
      items: {
        type: "object",
        properties: {
          item: { type: "string" },
          cheap_where: { type: "string" },
          dear_where: { type: "string" },
          cheap_price: { type: "string" },
          dear_price: { type: "string" },
          spread: { type: "string" },
          gap_percent: { type: "number" },
          why: { type: "string" },
          how: { type: "string" },
          catch: { type: "string" },
          leverage: { type: "string" },
          horizon: { type: "string" },
          source: { type: "string" },
        },
        required: [
          "item",
          "cheap_where",
          "dear_where",
          "spread",
          "gap_percent",
          "why",
          "how",
          "catch",
          "source",
        ],
      },
    },
  },
  required: ["opportunities"],
};

const OPPORTUNITY_PROMPT = `You are compiling a short, factual list of arbitrage gaps in the world economy right now: things that are worth materially less in one place than another, where the difference is real enough to act on. Use web search to find real reporting and real quoted prices from the past 60 days.

Only include a gap when the dearer price is at least 50% above the cheaper one. Leave out every smaller difference, however interesting, but never drop a gap that clears that line just to keep the list short.

Return between 10 and 14 gaps, best documented first. Look across commodity and metal prices in different markets, currency and parallel exchange rates, tariff and duty differences, shipping and freight costs on different routes, energy and electricity prices, food and agricultural prices, wage gaps for the same skill in different countries, licensed or subsidised goods, and anything a new trade rule, sanction or corridor has just repriced.

For each gap provide:
- item: what is mispriced, in a few words ("Copper cathode", "Used cars", "Nursing labour", "Argentine peso")
- cheap_where: the market where it is cheaper, with the country named
- dear_where: the market where it is dearer
- cheap_price: the price there as reported, with currency, unit and month ("$8,940/t, Nov 2026")
- dear_price: the price there as reported, same format
- spread: the size of the gap as a percentage of the cheaper price ("about 62%", "3.1x")
- gap_percent: the same gap as a plain number, the percentage by which the dearer price exceeds the cheaper one ("62")
- why: 2 to 3 sentences on why the gap exists — the tariff, quota, subsidy, currency control, freight cost, licensing rule, sanctions regime or information lag that keeps the two prices apart
- how: 2 to 3 sentences on what capturing it actually takes: capital, permits, a buyer and a seller, storage, freight, time, a local partner
- catch: 1 to 2 sentences on what stops most people: the risk, the cost that eats the spread, the legal limit, or the reason the gap may close first
- leverage: 1 to 2 sentences on how holding or controlling this flow converts into influence — who depends on it, who sets the rule, who can withhold it
- horizon: roughly how long the gap is expected to last ("weeks", "3 to 9 months", "years")
- source: the name of the publication the prices and facts come from, no URL and no headline

Draw the gaps from established outlets and specialist trade press, and widen the search as far as the reporting allows: different countries, goods, routes and rules. Include every gap you can point to a reported price for in the past 60 days, and when the reporting gives a range or an estimate rather than a single figure, say so instead of leaving the gap out. Never present a figure as certain when it is not.

Favour gaps a person or a small business could actually reach, but include larger ones when they are well documented. Leave out anything that exists only through smuggling, sanctions evasion or an illegal parallel market, and anything that would need state-scale capital or force to hold.

Rules: report only figures you can source, and attribute what the reporting says. Name a publication only if it actually appeared in your search results; if you cannot name where a figure came from, leave that gap out. Never invent a price, a spread or a source. Never tell the reader to buy, sell, ship or invest in anything, never promise or estimate a return, and never predict where a price will go. Describe the gap and what acting on it would require, nothing more.`;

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

const keepOrder = (items) => items;

// Two names for the same gap ("Rebar" and "Rebar (steel)") compare equal.
const keyOf = (name) =>
  String(name ?? "")
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const sameGap = (a, b) => a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);

// A gap already found stays on the board: a new scan adds to what is known
// rather than replacing it, so nothing that qualified quietly disappears.
function dedupe(items) {
  const keys = [];
  return items.filter((item) => {
    const key = keyOf(item?.item);
    if (!key || keys.some((existing) => sameGap(existing, key))) return false;
    keys.push(key);
    return true;
  });
}

// A gap only makes the board when the dearer price is at least 50% above the cheaper one.
const atLeastHalf = (item) => Number(item?.gap_percent) >= 50;

const FEEDS = {
  events: {
    entity: "EventFeed",
    key: "events",
    prompt: EVENT_PROMPT,
    schema: EVENT_SCHEMA,
    sort: sortEvents,
    limit: 12,
    cacheMs: 1000 * 60 * 20,
    minRefreshMs: 1000 * 60 * 2,
    failure: "Could not load the latest events.",
  },
  opportunities: {
    entity: "OpportunityFeed",
    key: "opportunities",
    prompt: OPPORTUNITY_PROMPT,
    schema: OPPORTUNITY_SCHEMA,
    filter: atLeastHalf,
    sort: keepOrder,
    merge: true,
    target: 8,
    limit: 14,
    more: loadMoreOpportunities,
    cacheMs: 1000 * 60 * 45,
    minRefreshMs: 1000 * 60 * 5,
    failure: "Could not load the latest opportunities.",
  },
};

function readCache(record) {
  if (!record?.data) return null;
  try {
    const parsed = JSON.parse(record.data);
    return Array.isArray(parsed) && parsed.length ? parsed : null;
  } catch {
    return null;
  }
}

function ageOf(record) {
  if (!record) return Infinity;
  return Date.now() - new Date(record.fetched_at ?? record.created_date).getTime();
}

async function writeFeed(base44, config, items) {
  const fetched_at = new Date().toISOString();
  const previous = await base44.entities[config.entity].list("-created_date", 20);
  for (const record of previous) {
    await base44.entities[config.entity].delete(record.id);
  }
  await base44.entities[config.entity].create({ data: JSON.stringify(items), fetched_at });
  return fetched_at;
}

async function load(base44, config, force) {
  const stored = await base44.entities[config.entity].list("-created_date", 1);
  const record = stored[0];
  const raw = readCache(record);
  const cached = raw ? config.sort(raw) : null;
  const age = ageOf(record);

  if (cached && age < config.cacheMs && (!force || age < config.minRefreshMs)) {
    return {
      [config.key]: cached,
      fetched_at: record.fetched_at ?? record.created_date,
      cached: true,
    };
  }

  try {
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: config.prompt,
      add_context_from_internet: true,
      model: "gemini_3_flash",
      response_json_schema: config.schema,
    });
    const list = Array.isArray(result?.[config.key]) ? result[config.key] : [];
    const kept = config.filter ? list.filter(config.filter) : list;
    let pool = config.merge && cached ? dedupe([...kept, ...cached]) : kept;

    // One scan rarely names every gap above the line, so top the board up with
    // a second pass that skips what is already known.
    if (config.more && pool.length < config.target) {
      const extra = await config
        .more(base44, pool.map((item) => item.item), config.target - pool.length)
        .catch(() => []);
      pool = dedupe([...pool, ...extra]);
    }

    const items = config.sort(pool).slice(0, config.limit);
    if (items.length === 0) throw new Error("Nothing returned.");

    const fetched_at = await writeFeed(base44, config, items);
    return { [config.key]: items, fetched_at, cached: false };
  } catch {
    if (cached) {
      return {
        [config.key]: cached,
        fetched_at: record.fetched_at ?? record.created_date,
        cached: true,
      };
    }
    return { error: config.failure };
  }
}

export const loadEvents = (base44, force = false) => load(base44, FEEDS.events, force);
export const loadOpportunities = (base44, force = false) =>
  load(base44, FEEDS.opportunities, force);

// Further gaps beyond the ones already on the board: same rules, minus the
// cache, and never a repeat of what the reader is already looking at.
export async function loadMoreOpportunities(base44, exclude = [], count = 10) {
  const shown = exclude.filter(Boolean).slice(0, 60);
  const prompt = shown.length
    ? `${OPPORTUNITY_PROMPT}

Already on the board, so do not repeat these or anything close to them: ${shown.join("; ")}. Return up to ${count} further gaps that meet every rule above.`
    : `${OPPORTUNITY_PROMPT}

Return up to ${count} gaps that meet every rule above.`;

  const result = await base44.integrations.Core.InvokeLLM({
    prompt,
    add_context_from_internet: true,
    model: "gemini_3_flash",
    response_json_schema: OPPORTUNITY_SCHEMA,
  });

  const list = Array.isArray(result?.opportunities) ? result.opportunities : [];
  const seen = shown.map(keyOf);
  return dedupe(list.filter(atLeastHalf))
    .filter((item) => {
      const key = keyOf(item?.item);
      return !seen.some((existing) => sameGap(existing, key));
    })
    .slice(0, count);
}