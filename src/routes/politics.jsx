import { createFileRoute } from "@tanstack/react-router";
import SectionPage from "@/components/blog/SectionPage";
import SectionTabs from "@/components/blog/SectionTabs";
import { listEntries } from "@/lib/server-fns";

export const Route = createFileRoute("/politics")({
  head: () => ({
    meta: [
      { title: "Politics · 222fire" },
      { name: "description", content: "Political writing and the events behind it." },
    ],
  }),
  loader: () => listEntries(),
  component: PoliticsPage,
});

function PoliticsPage() {
  const entries = Route.useLoaderData();
  return (
    <SectionPage
      section={{ id: "politics", label: "Politics" }}
      entries={entries}
      tools={<SectionTabs active="entries" />}
    />
  );
}