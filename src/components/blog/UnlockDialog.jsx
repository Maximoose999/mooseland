import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function UnlockDialog({ open, onOpenChange, onUnlock }) {
  const [phrase, setPhrase] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPhrase("");
    setError("");
    setBusy(false);
  }, [open]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onUnlock(phrase);
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "That is not the phrase.");
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-[1.75rem] border-primary/30 bg-background/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-3xl font-medium tracking-tight text-foreground">
            Speak the phrase
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4 pt-2">
          <input
            autoFocus
            type="text"
            value={phrase}
            onChange={(event) => setPhrase(event.target.value)}
            placeholder="type it exactly"
            aria-label="Passphrase"
            className="w-full rounded-full border border-border bg-card/60 px-5 py-3 font-body text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {error ? <p className="px-2 font-body text-xs text-destructive">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-primary px-5 py-3 font-body text-sm font-medium uppercase tracking-[0.2em] text-primary-foreground transition hover:brightness-110 disabled:opacity-60"
          >
            {busy ? "Opening…" : "Unlock"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}