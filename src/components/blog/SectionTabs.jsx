import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "entries", label: "Main entries", to: "/politics" },
  { id: "events", label: "Relevant events", to: "/politics/events" },
];

export default function SectionTabs({ active }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {TABS.map((tab) => (
        <Link
          key={tab.id}
          to={tab.to}
          className={cn(
            "rounded-full border px-4 py-2 font-body text-[0.6rem] uppercase tracking-[0.22em] transition",
            active === tab.id
              ? "border-primary/60 bg-primary/15 text-primary"
              : "border-border/60 text-muted-foreground hover:border-primary/40 hover:text-primary"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}