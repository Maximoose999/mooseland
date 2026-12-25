import { Fragment } from "react";
import { cn } from "@/lib/utils";

export default function SupplyChainChain({ steps, active, onSelect }) {
  return (
    <div className="flex items-stretch gap-1">
      {steps.map((step, index) => (
        <Fragment key={step.key}>
          {index > 0 ? (
            <span className="flex w-5 shrink-0 items-center justify-center">
              <svg viewBox="0 0 24 4" className="h-1 w-full overflow-visible" aria-hidden="true">
                <line
                  x1="0"
                  y1="2"
                  x2="24"
                  y2="2"
                  style={{ stroke: "hsl(var(--electric))" }}
                  strokeOpacity="0.6"
                  strokeWidth="1.4"
                  strokeDasharray="5 4"
                  className="anim-flow"
                />
              </svg>
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => onSelect(step.key)}
            className={cn(
              "min-w-0 flex-1 rounded-2xl border px-3 py-3 text-left transition",
              active === step.key
                ? "border-electric/60 bg-electric/10"
                : "border-border/60 bg-stone/40 hover:border-electric/40"
            )}
          >
            <span className="block font-body text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground/70">
              {step.label}
            </span>
            <span className="mt-1 block truncate font-heading text-lg text-foreground">
              {step.headline}
            </span>
            {step.sub ? (
              <span className="mt-0.5 block truncate font-body text-xs text-muted-foreground">
                {step.sub}
              </span>
            ) : null}
          </button>
        </Fragment>
      ))}
    </div>
  );
}