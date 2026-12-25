const ROUTE_SCHEMA = {
  type: "object",
  properties: {
    origin: {
      type: "object",
      properties: {
        name: { type: "string" },
        lat: { type: "number" },
        lng: { type: "number" },
      },
      required: ["name", "lat", "lng"],
    },
    destination: {
      type: "object",
      properties: {
        name: { type: "string" },
        lat: { type: "number" },
        lng: { type: "number" },
      },
      required: ["name", "lat", "lng"],
    },
    legs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          mode: { type: "string", enum: ["truck", "ship", "plane", "rail"] },
          from: { type: "string" },
          to: { type: "string" },
          detail: { type: "string" },
        },
        required: ["mode", "from", "to", "detail"],
      },
    },
  },
  required: ["origin", "destination", "legs"],
};

// Turns one price gap into the logistics that would actually carry it:
// a hub and coordinates for each side, then the cargo legs in order.
export async function planSupplyRoute(base44, opportunity) {
  const prompt = `You are mapping the real logistics behind a commodity arbitrage.

Commodity: ${opportunity.item}
Cheaper market: ${opportunity.cheap_where ?? "not stated"}
Dearer market: ${opportunity.dear_where ?? "not stated"}
How the trade is usually executed: ${opportunity.how ?? "not stated"}

Give the coordinates of the main port, hub or producing region that would serve each side (approximate decimal degrees: lat between -90 and 90, lng between -180 and 180), and the cargo route actually used to move this good from the cheaper market to the dearer one: 3 to 4 legs in order, each with the transport mode (truck, ship, plane or rail), the place it leaves, the place it arrives, and one short sentence on what happens there (loading, port handling, customs, distribution).

Use the modes this commodity really moves by. Keep place names short (city or port). Follow normal trade flows; do not invent exotic routes.`;

  const result = await base44.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: ROUTE_SCHEMA,
  });

  return result;
}