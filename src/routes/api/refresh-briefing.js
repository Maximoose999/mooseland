import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";

// Called hourly by the Briefing Refresh workflow so visitors always land on a
// current briefing. Admin only: it spends integration credits.
export const Route = createFileRoute("/api/refresh-briefing")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const { loadEvents, loadOpportunities } = await import("@/lib/briefings.server.js");
        const base44 = context.getBase44().asServiceRole;

        const events = await loadEvents(base44, true);
        const opportunities = await loadOpportunities(base44, true);

        return Response.json({
          events: events.error
            ? { error: events.error }
            : { count: events.events.length, fetched_at: events.fetched_at },
          opportunities: opportunities.error
            ? { error: opportunities.error }
            : {
                count: opportunities.opportunities.length,
                fetched_at: opportunities.fetched_at,
              },
        });
      },
    },
  },
});