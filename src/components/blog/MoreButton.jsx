import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export default function MoreButton({ onClick, loading }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 220);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-label="Show 10 more opportunities"
      className="fixed bottom-6 left-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-primary/60 bg-stone/90 text-primary shadow-[0_0_30px_hsl(var(--forest-glow)/0.35)] backdrop-blur-sm transition hover:bg-primary/20 disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 animate-ping rounded-full bg-primary/25"
      />
      {loading ? (
        <Loader2 className="relative h-5 w-5 animate-spin" />
      ) : (
        <span className="relative font-heading text-base">+10</span>
      )}
    </button>
  );
}