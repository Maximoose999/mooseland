const KINDS = [
  "farm",
  "mine",
  "warehouse",
  "processing",
  "port",
  "airport",
  "railyard",
  "merchant",
  "other",
];

const POINT = {
  type: "object",
  properties: {
    name: { type: "string" },
    lat: { type: "number" },
    lng: { type: "number" },
  },
  required: ["name", "lat", "lng"],
};

const ROUTE_SCHEMA = {
  type: "object",
  properties: {
    origin: POINT,
    destination: POINT,
    legs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          mode: { type: "string", enum: ["truck", "ship", "plane", "rail"] },
          from_kind: { type: "string", enum: KINDS },
          to_kind: { type: "string", enum: KINDS },
          from: POINT,
          to: POINT,
          via: { type: "array", items: POINT },
          detail: { type: "string" },
        },
        required: ["mode", "from_kind", "to_kind", "from", "to", "detail"],
      },
    },
  },
  required: ["origin", "destination", "legs"],
};

function cleanPoint(point) {
  if (!point) return null;
  const lat = Number(point.lat);
  const lng = Number(point.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    name: String(point.name ?? "").slice(0, 80),
    lat: Math.max(-85, Math.min(85, lat)),
    lng: Math.max(-180, Math.min(180, lng)),
  };
}

function cleanRoute(result) {
  const origin = cleanPoint(result?.origin);
  const destination = cleanPoint(result?.destination);
  const legs = (Array.isArray(result?.legs) ? result.legs : [])
    .map((leg) => {
      const from = cleanPoint(leg?.from);
      const to = cleanPoint(leg?.to);
      if (!from || !to) return null;
      return {
        mode: ["truck", "ship", "plane", "rail"].includes(leg.mode) ? leg.mode : "truck",
        from_kind: KINDS.includes(leg.from_kind) ? leg.from_kind : "other",
        to_kind: KINDS.includes(leg.to_kind) ? leg.to_kind : "other",
        from,
        to,
        via: (Array.isArray(leg.via) ? leg.via : [])
          .map(cleanPoint)
          .filter(Boolean)
          .slice(0, 3),
        detail: String(leg.detail ?? "").slice(0, 300),
      };
    })
    .filter(Boolean);

  if (!origin || !destination || legs.length === 0) {
    throw new Error("No route returned.");
  }

  return { origin, destination, legs };
}

// Turns one price gap into the logistics that would actually carry it: the
// facilities along the way, real sea lanes and road corridors, in order.
export async function planSupplyRoute(base44, opportunity) {
  const prompt = `You are mapping the real logistics behind a commodity arbitrage.

Commodity: ${opportunity.item}
Cheaper market: ${opportunity.cheap_where ?? "not stated"}
Dearer market: ${opportunity.dear_where ?? "not stated"}
How the trade is usually executed: ${opportunity.how ?? "not stated"}

Build the journey this good actually makes, from where it comes out of the ground to the buyer who pays the higher price, as 3 to 5 legs in order.

Facilities: name the real kind of place at each end of a leg with from_kind and to_kind (farm, mine, warehouse, processing, port, airport, railyard, merchant, other). Follow the chain the commodity really travels: the farm, mine or well where it is produced; a warehouse or processing facility where it is graded, dried, refined, packed or slaughtered; the export port; the import port; a distribution warehouse; and finally the merchant, factory or end buyer. Skip only the steps this good genuinely does not need.

Coordinates: give approximate decimal degrees for every place (lat -85 to 85, lng -180 to 180). Use the actual city, port or region, not a country centroid.

Routing realism:
- Sea legs must follow real shipping lanes, not straight lines across land. Put the straits, canals and transshipment ports the vessel actually passes in via, in order: for example Gibraltar and Suez, Bab el-Mandeb and Suez, Malacca, Panama, the Cape of Good Hope for Europe to Asia when Suez is not used, the English Channel, Hormuz, the Turkish straits. Keep via to at most 3 points per leg.
- Truck and rail legs must follow the road or rail corridor, not a straight line over water or mountains: put the main cities, border crossings or passes on the way in via.
- Air legs start and end at cargo airports, and via can name a hub airport if the cargo transships.
- Do not route a leg across an ocean by road, and do not route a ship through a canal it cannot fit.

Each leg also needs one short sentence in detail on what happens there: loading, grading, customs, container handling, distribution.

Keep place names short (city, port or region). Follow normal trade flows; do not invent exotic routes.`;

  const result = await base44.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: ROUTE_SCHEMA,
  });

  return cleanRoute(result);
}