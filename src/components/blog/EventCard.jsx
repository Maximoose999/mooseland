function formatEventDate(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export default function EventCard({ event }) {
  return (
    <article className="rounded-[1.6rem] border border-primary/20 bg-stone/85 p-6 backdrop-blur-sm transition duration-500 hover:border-primary/50 md:p-7">
      <div className="flex flex-wrap items-center gap-3">
        {event.region ? (
          <span className="rounded-full border border-primary/30 px-3 py-1 font-body text-[0.55rem] uppercase tracking-[0.22em] text-primary/80">
            {event.region}
          </span>
        ) : null}
        {event.date ? (
          <span className="font-body text-[0.6rem] uppercase tracking-[0.22em] text-muted-foreground/70">
            {formatEventDate(event.date)}
          </span>
        ) : null}
      </div>
      <h2 className="mt-3 font-heading text-2xl font-medium leading-tight tracking-tight text-foreground md:text-[1.7rem]">
        {event.title}
      </h2>
      {event.summary ? (
        <p className="mt-3 font-body text-sm leading-relaxed text-muted-foreground">{event.summary}</p>
      ) : null}
      {event.gap ? (
        <div className="mt-5 border-t border-primary/15 pt-4">
          <p className="font-body text-[0.55rem] uppercase tracking-[0.24em] text-primary/70">The gap</p>
          <p className="mt-2 font-body text-sm leading-relaxed text-foreground/80">{event.gap}</p>
        </div>
      ) : null}
      {event.outlook ? (
        <div className="mt-4 border-t border-primary/15 pt-4">
          <p className="font-body text-[0.55rem] uppercase tracking-[0.24em] text-primary/70">
            Where it leads
          </p>
          <p className="mt-2 font-body text-sm leading-relaxed text-muted-foreground">{event.outlook}</p>
        </div>
      ) : null}
      {event.source ? (
        <p className="mt-4 font-body text-[0.6rem] uppercase tracking-[0.22em] text-muted-foreground/60">
          via {event.source}
        </p>
      ) : null}
    </article>
  );
}