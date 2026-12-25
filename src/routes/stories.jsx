import { createFileRoute } from "@tanstack/react-router";
import SectionPage from "@/components/blog/SectionPage";
import { listEntries } from "@/lib/server-fns";

export const Route = createFileRoute("/stories")({
  head: () => ({
    meta: [
      { title: "Stories · 222fire" },
      { name: "description", content: "Fiction, mostly from the past." },
    ],
  }),
  loader: () => listEntries(),
  component: StoriesPage,
});

function StoriesPage() {
  const entries = Route.useLoaderData();
  return <SectionPage section={{ id: "stories", label: "Stories" }} entries={entries} />;
}