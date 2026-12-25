import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ClientOnly, Link, createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import AmberGlow from "@/components/forest/AmberGlow";
import SiteHeader from "@/components/blog/SiteHeader";
import RoutePanel from "@/components/supply/RoutePanel";
import { getArbitrageOpportunities, getSupplyRoute } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

const GlobeScene = lazy(() => import("@/components/supply/GlobeScene"));

export const Route = createFileRoute("/politics_/supply")({
  head: () => ({
    meta: [
      { title: "Supply chains · 222fire" },
      {
        name: "description",
        content: "Watch how a price gap actually moves: the earth, the route, the cargo.",
      },
    ],
  }),
  component: SupplyPage,
});

function SupplyPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(0);
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState("");
  const cache = useRef(new Map());
  const requestId = useRef(0);

  useEffect(() => {
    let alive = true;
    getArbitrageOpportunities({ data: { force: false } })
      .then((result) => {
        if (!alive) return;
        setItems(
          (result?.opportunities ?? []).filter(
            (entry) => !/electric/i.test(entry.item ?? "")
          )
        );
      })
      .catch(() => {
        if (alive) setError("The board is quiet right now.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const current = items[selected] ?? null;

  useEffect(() => {
    if (!current) return;
    const key = current.item;
    const cached = cache.current.get(key);
    if (cached) {
      setRoute(cached);
      setRouteError("");
      return;
    }

    const id = requestId.current + 1;
    requestId.current = id;
    setRoute(null);
    setRouteLoading(true);
    setRouteError("");

    getSupplyRoute({
      data: {
        item: current.item,
        cheap_where: current.cheap_where,
        dear_where: current.dear_where,
        how: current.how,
      },
    })
      .then((result) => {
        if (id !== requestId.current) return;
        cache.current.set(key, result);
        setRoute(result);
      })
      .catch(() => {
        if (id === requestId.current) setRouteError("Could not map this route. Try another.");
      })
      .finally(() => {
        if (id === requestId.current) setRouteLoading(false);
      });
  }, [current]);

  const loadingLabel = (
    <div className="flex h-full items-center justify-center font-body text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground/60">
      Loading the earth…
    </div>
  );

  return (
    <>
      <AmberGlow />
      <SiteHeader active="politics" />

      <main className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-24 pt-28 md:pt-32">
        <Link
          to="/politics/opportunities"
          className="font-body text-[0.6rem] uppercase tracking-[0.24em] text-muted-foreground/70 transition hover:text-primary"
        >
          ← Opportunities
        </Link>
        <h1 className="mt-4 font-heading text-4xl font-medium tracking-tight text-foreground md:text-5xl">
          Supply chains
        </h1>

        {loading ? (
          <p className="mt-6 font-body text-sm text-muted-foreground/70">Reading the board…</p>
        ) : null}
        {error ? <p className="mt-6 font-body text-sm text-destructive">{error}</p> : null}

        {items.length > 0 ? (
          <>
            <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
              {items.map((entry, index) => (
                <button
                  key={`${entry.item}-${index}`}
                  type="button"
                  onClick={() => setSelected(index)}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 font-body text-xs transition",
                    index === selected
                      ? "border-electric/60 bg-electric/10 text-electric"
                      : "border-border/60 text-muted-foreground hover:border-electric/40"
                  )}
                >
                  {entry.item}
                  <span className="ml-2 opacity-60">+{Math.round(entry.gap_percent)}%</span>
                </button>
              ))}
            </div>

            <div className="relative mt-5 h-[54vh] min-h-[320px] overflow-hidden rounded-[2rem] border border-electric/15 bg-background/60">
              <div className="forest-glow anim-glow absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full" />
              <ClientOnly fallback={loadingLabel}>
                <Suspense fallback={loadingLabel}>
                  <GlobeScene route={route} />
                </Suspense>
              </ClientOnly>
              {routeLoading ? (
                <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-electric/30 bg-background/70 px-3 py-1.5 font-body text-[0.6rem] uppercase tracking-[0.18em] text-electric">
                  <Loader2 className="h-3 w-3 animate-spin" /> Tracing the route
                </div>
              ) : null}
              <div className="pointer-events-none absolute bottom-4 right-4 font-body text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground/50">
                Drag to turn · scroll or pinch to zoom
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <p className="font-body text-[0.6rem] uppercase tracking-[0.22em] text-muted-foreground/70">
                {route?.origin?.name ?? current?.cheap_where ?? "Low"} →{" "}
                {route?.destination?.name ?? current?.dear_where ?? "High"}
              </p>
              {current?.spread ? (
                <p className="font-body text-[0.6rem] uppercase tracking-[0.22em] text-electric/80">
                  {current.spread}
                </p>
              ) : null}
            </div>

            {routeError ? (
              <p className="mt-4 font-body text-sm text-destructive">{routeError}</p>
            ) : null}

            <div className="mt-5">
              <RoutePanel route={route} />
            </div>
          </>
        ) : null}
      </main>
    </>
  );
}