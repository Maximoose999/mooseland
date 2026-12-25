import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import SupplyChainChain from "@/components/blog/SupplyChainChain";
import { cn } from "@/lib/utils";

function buildSteps(opportunity) {
  if (!opportunity) return [];
  return [
    {
      key: "low",
      label: "Low side",
      headline: opportunity.cheap_where || "Origin",
      sub: opportunity.cheap_price,
      note: `Cheapest here${opportunity.horizon ? ` · ${opportunity.horizon}` : ""}.`,
    },
    {
      key: "gap",
      label: "The gap",
      headline: opportunity.spread || `${Math.round(opportunity.gap_percent)}% spread`,
      sub: `${Math.round(opportunity.gap_percent)}% above the low price`,
      note: opportunity.why,
    },
    {
      key: "high",
      label: "High side",
      headline: opportunity.dear_where || "Destination",
      sub: opportunity.dear_price,
      note: opportunity.leverage,
    },
  ];
}

function Detail({ label, text }) {
  if (!text) return null;
  return (
    <div className="rounded-2xl border border-border/40 p-3">
      <p className="font-body text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground/70">
        {label}
      </p>
      <p className="mt-1 font-body text-xs leading-relaxed text-foreground/75">{text}</p>
    </div>
  );
}

export default function SupplyChainDialog({ open, onOpenChange, items }) {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState("low");

  const current = items[index] ?? items[0] ?? null;
  const steps = buildSteps(current);
  const activeStep = steps.find((entry) => entry.key === step) ?? steps[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto border-electric/20 bg-stone/95">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-normal tracking-tight">
            Supply chains
          </DialogTitle>
          <DialogDescription className="font-body text-xs leading-relaxed text-muted-foreground">
            Pick a gap, then trace it from the low side to the high side.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
          <div className="max-h-[36vh] space-y-1 overflow-y-auto pr-1">
            {items.map((entry, entryIndex) => (
              <button
                key={`${entry.item}-${entryIndex}`}
                type="button"
                onClick={() => {
                  setIndex(entryIndex);
                  setStep("low");
                }}
                className={cn(
                  "w-full rounded-xl px-3 py-2 text-left font-body text-sm transition",
                  entryIndex === index
                    ? "bg-electric/15 text-electric"
                    : "text-muted-foreground hover:bg-muted/60"
                )}
              >
                <span className="block truncate">{entry.item}</span>
                <span className="block text-[0.6rem] uppercase tracking-[0.16em] opacity-70">
                  +{Math.round(entry.gap_percent)}%
                </span>
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <SupplyChainChain steps={steps} active={activeStep?.key} onSelect={setStep} />

            {activeStep ? (
              <div className="rounded-2xl border border-border/60 bg-background/40 p-4">
                <p className="font-body text-[0.55rem] uppercase tracking-[0.2em] text-electric/80">
                  {activeStep.label}
                </p>
                <p className="mt-1 font-heading text-xl text-foreground">{activeStep.headline}</p>
                {activeStep.sub ? (
                  <p className="font-body text-sm text-muted-foreground">{activeStep.sub}</p>
                ) : null}
                {activeStep.note ? (
                  <p className="mt-2 font-body text-sm leading-relaxed text-foreground/80">
                    {activeStep.note}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Detail label="How it moves" text={current?.how} />
              <Detail label="The catch" text={current?.catch} />
            </div>

            {current?.source ? (
              <p className="font-body text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground/60">
                Source: {current.source}
              </p>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}