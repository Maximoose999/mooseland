import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "politics", label: "Politics" },
  { id: "stories", label: "Stories" },
];

export default function EntryDialog({ open, onOpenChange, initial, defaultSection, onSave }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [section, setSection] = useState("politics");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? "");
    setBody(initial?.body ?? "");
    setSection(initial?.section ?? defaultSection ?? "politics");
    setError("");
    setSaving(false);
  }, [open, initial, defaultSection]);

  const submit = async (event) => {
    event.preventDefault();
    if (!title.trim()) {
      setError("A title, at least.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({ title: title.trim(), body: body.trim(), section });
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "Could not save.");
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-y-auto rounded-[1.75rem] border-primary/30 bg-background/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-3xl font-medium tracking-tight text-foreground">
            {initial ? "Edit entry" : "New entry"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4 pt-2">
          <div className="flex gap-2">
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  "rounded-full border px-4 py-2 font-body text-[0.65rem] uppercase tracking-[0.22em] transition",
                  section === item.id
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/40"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Title"
            aria-label="Title"
            className="w-full rounded-2xl border border-border bg-card/60 px-5 py-3 font-heading text-xl text-foreground placeholder:text-muted-foreground/50 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/25"
          />

          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write it out…"
            aria-label="Body"
            rows={9}
            className="w-full resize-y rounded-2xl border border-border bg-card/60 px-5 py-4 font-body text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/25"
          />

          {error ? <p className="px-2 font-body text-xs text-destructive">{error}</p> : null}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-primary px-5 py-3 font-body text-sm font-medium uppercase tracking-[0.2em] text-primary-foreground transition hover:brightness-110 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}