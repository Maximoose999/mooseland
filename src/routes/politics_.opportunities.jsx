import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import ForestScene from "@/components/forest/ForestScene";
import SiteHeader from "@/components/blog/SiteHeader";
import Opportunities from "@/components/blog/Opportunities";

export const Route = createFileRoute("/politics_/opportunities")({
  head: () => ({
    meta: [
      { title: "Opportunities · 222fire" },
      {
        name: "description",
        content:
          "Where the same thing is worth far less in one place than another right now, and what it takes to act on it.",
      },
    ],
  }),
  component: OpportunitiesPage,
});

function OpportunitiesPage() {
  return (
    <>
      <ForestScene />
      <SiteHeader active="politics" />

      <main className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-24 pt-28 md:pt-32">
        <Link
          to="/politics/events"
          className="inline-flex items-center gap-2 font-body text-[0.6rem] uppercase tracking-[0.24em] text-muted-foreground/70 transition hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Relevant events
        </Link>

        <h1 className="mt-5 font-heading text-4xl font-medium tracking-tight text-foreground md:text-5xl">
          Opportunities
        </h1>
        <p className="mt-3 max-w-xl font-body text-sm leading-relaxed text-muted-foreground">
          Where the same thing is worth far less in one place than another right now: price gaps, rule
          gaps, and the bottlenecks between them, gathered from current reporting.
        </p>
        <p className="mt-3 max-w-xl font-body text-[0.7rem] leading-relaxed text-muted-foreground/60">
          A reading of reported gaps, not investment advice. Every figure comes from the source named on
          the card.
        </p>

        <div className="mt-10">
          <Opportunities />
        </div>
      </main>
    </>
  );
}