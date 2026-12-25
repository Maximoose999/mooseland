import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import OpportunityCard from "@/components/blog/OpportunityCard";
import MoreButton from "@/components/blog/MoreButton";
import GlobeButton from "@/components/blog/GlobeButton";
import SupplyChainDialog from "@/components/blog/SupplyChainDialog";
import { getArbitrageOpportunities, getMoreOpportunities } from "@/lib/server-fns";
import { formatTimestamp } from "@/lib/dates";

const REFRESH_EVERY_MS = 1000 * 60 * 30;

export default function Opportunities() {
  const [items, setItems] = useState([]);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState("");
  const [moreError, setMoreError] = useState("");
  const [chainOpen, setChainOpen] = useState(false);

  const load = async (force, silent) => {
    if (!silent) {
      setLoading(true);
      setError("");
    }
    try {
      const result = await getArbitrageOpportunities({ data: { force: Boolean(force) } });
      if (result?.error) throw new Error(result.error);
      setItems(result?.opportunities ?? []);
      setFetchedAt(result?.fetched_at ?? null);
      setError("");
    } catch {
      if (!silent) setError("The board is quiet right now. Try again in a moment.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadMore = async () => {
    setMoreLoading(true);
    setMoreError("");
    try {
      const result = await getMoreOpportunities({
        data: { exclude: items.map((entry) => entry.item) },
      });
      const extra = result?.opportunities ?? [];
      if (extra.length === 0) {
        setMoreError("No further gaps above 50% right now. Refresh to scan again.");
        return;
      }
      setItems((current) => [...current, ...extra]);
    } catch {
      setMoreError("Could not reach the board. Try again in a moment.");
    } finally {
      setMoreLoading(false);
    }
  };

  useEffect(() => {
    load(false, false);
    const timer = setInterval(() => load(false, true), REFRESH_EVERY_MS);
    const onFocus = () => load(false, true);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="font-body text-[0.6rem] uppercase tracking-[0.24em] text-muted-foreground/70">
          {loading
            ? "Reading the markets…"
            : fetchedAt
              ? `Updated ${formatTimestamp(fetchedAt)}`
              : "Live board"}
        </p>
        <button
          type="button"
          onClick={() => load(true, false)}
          disabled={loading}
          className="flex items-center gap-2 rounded-full border border-primary/40 px-4 py-2 font-body text-[0.6rem] uppercase tracking-[0.2em] text-primary transition hover:bg-primary/15 disabled:opacity-50"
        >
          <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> Refresh
        </button>
      </div>

      {error ? (
        <p className="font-body text-sm text-destructive">{error}</p>
      ) : loading && items.length === 0 ? (
        <div className="space-y-5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-[1.6rem] border border-primary/10 bg-stone/60"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="font-body text-sm text-muted-foreground/70">Nothing mispriced worth naming just now.</p>
      ) : (
        <div className="space-y-5">
          {items.map((item, index) => (
            <OpportunityCard key={`${item.item}-${index}`} item={item} />
          ))}
          {moreError ? (
            <p className="font-body text-sm text-muted-foreground/70">{moreError}</p>
          ) : null}
        </div>
      )}

      {items.length > 0 ? (
        <>
          <MoreButton onClick={loadMore} loading={moreLoading} watch={items.length} />
          <GlobeButton onClick={() => setChainOpen(true)} watch={items.length} />
          <SupplyChainDialog open={chainOpen} onOpenChange={setChainOpen} items={items} />
        </>
      ) : null}
    </div>
  );
}