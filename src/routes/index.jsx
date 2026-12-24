import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import ForestScene from "@/components/forest/ForestScene";
import HiddenCorner from "@/components/blog/HiddenCorner";
import UnlockDialog from "@/components/blog/UnlockDialog";
import SectionBlock from "@/components/blog/SectionBlock";
import ReadingDialog from "@/components/blog/ReadingDialog";
import EntryDialog from "@/components/blog/EntryDialog";
import EditBar from "@/components/blog/EditBar";
import {
  deleteEntry as deleteEntryFn,
  listEntries,
  reorderEntries,
  saveEntry as saveEntryFn,
  unlockEdit,
} from "@/lib/server-fns";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "222fire" },
      { name: "description", content: "222fire — politics and stories, kept in the canopy." },
    ],
  }),
  loader: () => listEntries(),
  component: HomePage,
});

const SECTIONS = [
  { id: "politics", label: "Politics" },
  { id: "stories", label: "Stories" },
];

const STORAGE_KEY = "222fire-edit-token";

function message(error, fallback) {
  const text = error?.message;
  return text && text.length < 90 ? text : fallback;
}

function HomePage() {
  const entries = Route.useLoaderData();
  const router = useRouter();

  const [token, setToken] = useState(null);
  const [editing, setEditing] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [reading, setReading] = useState(null);
  const [draftOpen, setDraftOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const [draftSection, setDraftSection] = useState("politics");

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        setToken(saved);
        setEditing(true);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  const bySection = useMemo(() => {
    const map = {};
    for (const section of SECTIONS) {
      map[section.id] = (entries ?? [])
        .filter((entry) => entry.section === section.id)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    return map;
  }, [entries]);

  const unlock = async (phrase) => {
    const result = await unlockEdit({ data: { passphrase: phrase } });
    if (!result.ok) throw new Error(result.error);
    setToken(result.token);
    setEditing(true);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, result.token);
    } catch {
      /* storage unavailable */
    }
  };

  const lock = () => {
    setEditing(false);
    setToken(null);
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
  };

  const openNew = (section) => {
    setDraft(null);
    setDraftSection(section);
    setDraftOpen(true);
  };

  const openEdit = (entry) => {
    setDraft(entry);
    setDraftOpen(true);
  };

  const persistEntry = async (values) => {
    try {
      await saveEntryFn({ data: { token, ...values, id: draft?.id } });
      await router.invalidate();
    } catch (error) {
      throw new Error(message(error, "Could not save. Try again."));
    }
  };

  const removeEntry = async (entry) => {
    try {
      await deleteEntryFn({ data: { token, id: entry.id } });
      await router.invalidate();
    } catch (error) {
      throw new Error(message(error, "Could not delete. Try again."));
    }
  };

  const moveEntry = async (entry, direction) => {
    const list = (bySection[entry.section] ?? []).map((item) => item.id);
    const index = list.indexOf(entry.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    const ids = [...list];
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    try {
      await reorderEntries({ data: { token, ids } });
      await router.invalidate();
    } catch (error) {
      throw new Error(message(error, "Could not reorder. Try again."));
    }
  };

  return (
    <>
      <ForestScene />

      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-5">
        <a href="#top" className="font-heading text-lg tracking-[0.35em] text-foreground/80">
          222
        </a>
        <nav className="flex items-center gap-6 pr-14 font-body text-[0.6rem] uppercase tracking-[0.28em] text-foreground/55">
          <a href="#politics" className="transition hover:text-primary">
            Politics
          </a>
          <a href="#stories" className="transition hover:text-primary">
            Stories
          </a>
        </nav>
      </header>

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
            <a href="#politics" className="text-foreground/60 transition hover:text-primary">
              Politics
            </a>
            <span className="h-1 w-1 rounded-full bg-primary/60" />
            <a href="#stories" className="text-foreground/60 transition hover:text-primary">
              Stories
            </a>
          </div>
          <a
            href="#politics"
            aria-label="Scroll to entries"
            className="relative mt-16 text-primary/60 transition hover:text-primary"
          >
            <ChevronDown className="anim-sway h-5 w-5" />
          </a>
        </section>

        {SECTIONS.map((section) => (
          <SectionBlock
            key={section.id}
            section={section}
            entries={bySection[section.id] ?? []}
            editing={editing}
            onOpen={setReading}
            onMove={moveEntry}
            onEdit={openEdit}
            onDelete={removeEntry}
            onAdd={openNew}
          />
        ))}

        <footer className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-16 pt-10">
          <div className="flex items-center justify-between border-t border-border/40 pt-6 font-body text-[0.6rem] uppercase tracking-[0.28em] text-muted-foreground/60">
            <span>222fire</span>
            <span>2026</span>
          </div>
        </footer>
      </main>

      <HiddenCorner onOpen={() => setUnlockOpen(true)} />

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} onUnlock={unlock} />

      <EntryDialog
        open={draftOpen}
        onOpenChange={setDraftOpen}
        initial={draft}
        defaultSection={draftSection}
        onSave={persistEntry}
      />

      <ReadingDialog entry={reading} onOpenChange={(value) => !value && setReading(null)} />

      {editing ? <EditBar onNew={() => openNew("politics")} onLock={lock} /> : null}
    </>
  );
}