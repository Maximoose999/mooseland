import { Link } from "@tanstack/react-router";
import { Globe } from "lucide-react";
import useAtPageEnd from "@/hooks/useAtPageEnd";

export default function GlobeButton({ watch }) {
  const visible = useAtPageEnd(watch);

  if (!visible) return null;

  return (
    <Link
      to="/politics/supply"
      aria-label="Open the supply chain globe"
      className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-electric/45 bg-electric/10 text-electric backdrop-blur-sm transition hover:bg-electric/20"
    >
      <span
        aria-hidden="true"
        className="anim-glow absolute -inset-1 rounded-full bg-electric/20"
      />
      <Globe className="anim-spin-slow relative h-6 w-6" />
    </Link>
  );
}