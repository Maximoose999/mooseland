import { Loader2 } from "lucide-react";
import useAtPageEnd from "@/hooks/useAtPageEnd";

export default function MoreButton({ onClick, loading, watch }) {
  const visible = useAtPageEnd(watch);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-label="Show 10 more opportunities"
      className="fixed bottom-6 left-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-electric/45 bg-electric/10 text-electric backdrop-blur-sm transition hover:bg-electric/20 disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className="anim-glow absolute -inset-1 rounded-full bg-electric/20"
      />
      {loading ? (
        <Loader2 className="relative h-5 w-5 animate-spin" />
      ) : (
        <span className="relative font-heading text-base">+10</span>
      )}
    </button>
  );
}