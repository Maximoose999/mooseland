import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import EventCard from "@/components/blog/EventCard";
import { getGeopoliticalEvents } from "@/lib/server-fns";
import { formatTimestamp } from "@/lib/dates";

const REFRESH_EVERY_MS = 1000 * 60 * 10;

export default function RelevantEvents() {
  const [events, setEvents] = useState([]);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async (force, silent) => {
    if (!silent) {
      setLoading(true);
      setError("");
    }
    try {
      const result = await getGeopoliticalEvents({ data: { force: Boolean(force) } });
      if (result?.error) throw new Error(result.error);
      setEvents(result?.events ?? []);
      setFetchedAt(result?.fetched_at ?? null);
      setError("");
    } catch {
      if (!silent) setError("The wire is quiet right now. Try again in a moment.");
    } finally {
      if (!silent) setLoading(false);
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
            ? "Reading the wire…"
            : fetchedAt
              ? `Updated ${formatTimestamp(fetchedAt)}`
              : "Live briefing"}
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

      <p className="mb-6 max-w-2xl font-body text-sm leading-relaxed text-muted-foreground/80">
        Global trade, price gaps and the direction of travel, read for the difference it opens up and where it
        leads from here.
      </p>

      {error ? (
        <p className="font-body text-sm text-destructive">{error}</p>
      ) : loading && events.length === 0 ? (
        <div className="space-y-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-[1.6rem] border border-primary/10 bg-stone/60"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="font-body text-sm text-muted-foreground/70">Nothing to report just yet.</p>
      ) : (
        <div className="space-y-5">
          {events.map((event, index) => (
            <EventCard key={`${event.title}-${index}`} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}