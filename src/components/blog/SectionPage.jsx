import { useEffect, useMemo, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import ForestScene from "@/components/forest/ForestScene";
import SiteHeader from "@/components/blog/SiteHeader";
import SectionBlock from "@/components/blog/SectionBlock";
import EntryList from "@/components/blog/EntryList";
import HiddenCorner from "@/components/blog/HiddenCorner";
import UnlockDialog from "@/components/blog/UnlockDialog";
import EntryDialog from "@/components/blog/EntryDialog";
import ReadingDialog from "@/components/blog/ReadingDialog";
import EditBar from "@/components/blog/EditBar";
import {
  deleteEntry as deleteEntryFn,
  reorderEntries,
  saveEntry as saveEntryFn,
  unlockEdit,
} from "@/lib/server-fns";

const STORAGE_KEY = "222fire-edit-token";

function message(error, fallback) {
  const text = error?.message;
  return text && text.length < 90 ? text : fallback;
}

export default function SectionPage({ section, entries, tools }) {
  const router = useRouter();

  const [token, setToken] = useState(null);
  const [editing, setEditing] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [reading, setReading] = useState(null);
  const [draftOpen, setDraftOpen] = useState(false);
  const [draft, setDraft] = useState(null);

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

  const list = useMemo(
    () =>
      (entries ?? [])
        .filter((entry) => entry.section === section.id)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [entries, section.id]
  );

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

  const openNew = () => {
    setDraft(null);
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
    const ids = list.map((item) => item.id);
    const index = ids.indexOf(entry.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ids.length) return;
    const next = [...ids];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    try {
      await reorderEntries({ data: { token, ids: next } });
      await router.invalidate();
    } catch (error) {
      throw new Error(message(error, "Could not reorder. Try again."));
    }
  };

  return (
    <>
      <ForestScene />
      <SiteHeader active={section.id} />

      <main className="relative z-10">
        <SectionBlock section={section} editing={editing} onAdd={openNew} tools={tools}>
          <EntryList
            section={section}
            entries={list}
            editing={editing}
            onOpen={setReading}
            onMove={moveEntry}
            onEdit={openEdit}
            onDelete={removeEntry}
          />
        </SectionBlock>

        <footer className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-16 pt-10">
          <div className="flex items-center justify-between border-t border-border/40 pt-6 font-body text-[0.6rem] uppercase tracking-[0.28em] text-muted-foreground/60">
            <span>222fire</span>
            <span>{section.label}</span>
          </div>
        </footer>
      </main>

      <HiddenCorner onOpen={() => setUnlockOpen(true)} />

      <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} onUnlock={unlock} />

      <EntryDialog
        open={draftOpen}
        onOpenChange={setDraftOpen}
        initial={draft}
        defaultSection={section.id}
        onSave={persistEntry}
      />

      <ReadingDialog entry={reading} onOpenChange={(value) => !value && setReading(null)} />

      {editing ? <EditBar onNew={openNew} onLock={lock} /> : null}
    </>
  );
}