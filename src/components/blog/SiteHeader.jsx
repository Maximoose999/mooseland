import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export default function SiteHeader({ active }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-5">
      <Link
        to="/"
        className="font-heading text-lg tracking-[0.35em] text-foreground/80 transition hover:text-primary"
      >
        222
      </Link>
      <nav className="flex items-center gap-6 pr-14 font-body text-[0.6rem] uppercase tracking-[0.28em]">
        <Link
          to="/politics"
          className={cn(
            "transition hover:text-primary",
            active === "politics" ? "text-primary" : "text-foreground/55"
          )}
        >
          Politics
        </Link>
        <Link
          to="/stories"
          className={cn(
            "transition hover:text-primary",
            active === "stories" ? "text-primary" : "text-foreground/55"
          )}
        >
          Stories
        </Link>
      </nav>
    </header>
  );
}