import { createFileRoute } from "@tanstack/react-router";
import ForestScene from "@/components/forest/ForestScene";
import SiteHeader from "@/components/blog/SiteHeader";
import SectionTabs from "@/components/blog/SectionTabs";
import RelevantEvents from "@/components/blog/RelevantEvents";
import OpportunityButton from "@/components/blog/OpportunityButton";

export const Route = createFileRoute("/politics_/events")({
  head: () => ({
    meta: [
      { title: "Relevant events · 222fire" },
      { name: "description", content: "The latest global geopolitical events, pulled fresh." },
    ],
  }),
  component: EventsPage,
});

function EventsPage() {
  return (
    <>
      <ForestScene />
      <SiteHeader active="politics" />

      <main className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-20 pt-28 md:pt-32">
        <h1 className="font-heading text-4xl font-medium tracking-tight text-foreground md:text-5xl">
          Relevant events
        </h1>
        <p className="mt-3 max-w-xl font-body text-sm leading-relaxed text-muted-foreground">
          A running read on the latest global geopolitical developments, gathered from reporting on the
          web.
        </p>
        <div className="mb-10 mt-8">
          <SectionTabs active="events" />
        </div>

        <RelevantEvents />
      </main>

      <OpportunityButton />
    </>
  );
}