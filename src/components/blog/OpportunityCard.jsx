import { ArrowRight } from "lucide-react";

function Block({ label, children }) {
  return (
    <div>
      <p className="font-body text-[0.55rem] uppercase tracking-[0.24em] text-primary/70">{label}</p>
      <p className="mt-1.5 font-body text-sm leading-relaxed text-muted-foreground">{children}</p>
    </div>
  );
}

function Side({ label, place, price, align }) {
  return (
    <div className={align}>
      <p className="font-body text-[0.55rem] uppercase tracking-[0.24em] text-muted-foreground/60">
        {label}
      </p>
      <p className="mt-1 font-heading text-xl leading-tight text-foreground">{price}</p>
      <p className="mt-0.5 font-body text-[0.7rem] text-muted-foreground/80">{place}</p>
    </div>
  );
}

export default function OpportunityCard({ item }) {
  return (
    <article className="rounded-[1.6rem] border border-primary/20 bg-stone/85 p-6 backdrop-blur-sm transition duration-500 hover:border-primary/50 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-heading text-2xl font-medium leading-tight tracking-tight text-foreground md:text-[1.7rem]">
          {item.item}
        </h2>
        <div className="flex items-center gap-2">
          {item.spread ? (
            <span className="rounded-full border border-primary/50 bg-primary/15 px-3 py-1 font-body text-[0.6rem] uppercase tracking-[0.2em] text-primary">
              {item.spread}
            </span>
          ) : null}
          {item.horizon ? (
            <span className="font-body text-[0.55rem] uppercase tracking-[0.22em] text-muted-foreground/60">
              {item.horizon}
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-4 rounded-[1.2rem] border border-primary/15 bg-background/40 p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <Side label="Cheap there" place={item.cheap_where} price={item.cheap_price} />
        <ArrowRight className="mx-auto hidden h-4 w-4 text-primary/50 sm:block" />
        <Side
          label="Dear there"
          place={item.dear_where}
          price={item.dear_price}
          align="sm:text-right"
        />
      </div>

      <div className="mt-5 space-y-4">
        {item.why ? <Block label="Why the gap exists">{item.why}</Block> : null}
        {item.how ? <Block label="What it takes">{item.how}</Block> : null}
        {item.catch ? <Block label="The catch">{item.catch}</Block> : null}
        {item.leverage ? <Block label="Leverage">{item.leverage}</Block> : null}
      </div>

      {item.source ? (
        <p className="mt-5 border-t border-primary/15 pt-4 font-body text-[0.6rem] uppercase tracking-[0.22em] text-muted-foreground/60">
          via {item.source}
        </p>
      ) : null}
    </article>
  );
}