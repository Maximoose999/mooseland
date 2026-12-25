import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export default function MoreButton({ onClick, loading, watch }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const atEnd = window.innerHeight + window.scrollY >= doc.scrollHeight - 24;
      setVisible(atEnd);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [watch]);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-label="Show 10 more opportunities"
      className="fixed bottom-6 left-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-secondary/70 bg-secondary/85 text-foreground shadow-[0_0_30px_hsl(var(--secondary)/0.5)] backdrop-blur-sm transition hover:bg-secondary disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className="anim-glow absolute -inset-1 rounded-full bg-secondary/40"
      />
      {loading ? (
        <Loader2 className="relative h-5 w-5 animate-spin" />
      ) : (
        <span className="relative font-heading text-base">+10</span>
      )}
    </button>
  );
}