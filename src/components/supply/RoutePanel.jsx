import { Plane, Ship, TrainFront, Truck } from "lucide-react";

const MODES = {
  truck: { label: "Truck", Icon: Truck },
  ship: { label: "Ship", Icon: Ship },
  plane: { label: "Plane", Icon: Plane },
  rail: { label: "Rail", Icon: TrainFront },
};

const KINDS = {
  farm: "Farm",
  mine: "Mine",
  warehouse: "Warehouse",
  processing: "Processing",
  port: "Port",
  airport: "Airport",
  railyard: "Rail yard",
  merchant: "Merchant",
};

const nameOf = (node) => (typeof node === "string" ? node : (node?.name ?? ""));
const kindOf = (kind) => KINDS[kind] ?? "";

export default function RoutePanel({ route }) {
  if (!route?.legs?.length) return null;

  return (
    <ol className="space-y-3">
      {route.legs.map((leg, index) => {
        const mode = MODES[leg.mode] ?? MODES.truck;
        const chain = [kindOf(leg.from_kind), kindOf(leg.to_kind)].filter(Boolean).join(" → ");
        return (
          <li
            key={`${leg.mode}-${index}`}
            className="flex gap-3 rounded-2xl border border-border/50 bg-stone/40 p-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-electric/40 bg-electric/10 text-electric">
              <mode.Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-body text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground/70">
                {mode.label}
                {chain ? ` · ${chain}` : ""}
              </p>
              <p className="mt-1 font-body text-sm text-foreground/85">
                {nameOf(leg.from)} → {nameOf(leg.to)}
              </p>
              <p className="mt-1 font-body text-sm leading-relaxed text-foreground/70">
                {leg.detail}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}