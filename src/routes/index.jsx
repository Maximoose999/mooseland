import { createFileRoute, Link } from "@tanstack/react-router";
import ForestScene from "@/components/forest/ForestScene";
import SiteHeader from "@/components/blog/SiteHeader";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "222fire" },
      { name: "description", content: "222fire — politics and stories, kept in the canopy." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <>
      <ForestScene />
      <SiteHeader />

      <main id="top" className="relative z-10">
        <section className="relative flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
          <div
            aria-hidden="true"
            className="anim-glow forest-glow pointer-events-none absolute h-[44vh] w-[44vh] rounded-full opacity-70"
          />
          <h1 className="relative font-display text-[clamp(4.5rem,17vw,13rem)] font-medium leading-[0.85] tracking-tight text-foreground drop-shadow-[0_0_60px_hsl(var(--forest-glow)/0.35)]">
            222fire
          </h1>
          <div className="relative mt-10 flex items-center gap-7 font-body text-[0.6rem] uppercase tracking-[0.34em]">
            <Link to="/politics" className="text-foreground/60 transition hover:text-primary">
              Politics
            </Link>
            <span className="h-1 w-1 rounded-full bg-primary/60" />
            <Link to="/stories" className="text-foreground/60 transition hover:text-primary">
              Stories
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}