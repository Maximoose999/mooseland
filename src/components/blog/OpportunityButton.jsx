import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export default function OpportunityButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY + window.innerHeight;
      const height = document.documentElement.scrollHeight;
      setVisible(scrolled >= height - 140);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-6 transition-all duration-500",
        visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      )}
    >
      <Link
        to="/politics/opportunities"
        tabIndex={visible ? 0 : -1}
        aria-hidden={!visible}
        className="pointer-events-auto relative isolate flex items-center gap-2 rounded-full border border-primary/70 bg-primary px-5 py-2.5 font-body text-[0.65rem] uppercase tracking-[0.24em] text-primary-foreground shadow-[0_0_30px_hsl(var(--primary)/0.55)] transition hover:shadow-[0_0_46px_hsl(var(--primary)/0.85)]"
      >
        <span
          aria-hidden
          className="anim-glow absolute inset-0 -z-10 rounded-full bg-primary/50 blur-lg"
        />
        <Sparkles className="h-3.5 w-3.5" />
        Opportunities
      </Link>
    </div>
  );
}