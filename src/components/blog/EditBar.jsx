import { Lock, Plus, Sparkles } from "lucide-react";

export default function EditBar({ onNew, onLock }) {
  return (
    <div className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-6">
      <div className="flex items-center gap-1 rounded-full border border-primary/40 bg-background/85 p-1.5 shadow-[0_16px_50px_-16px_hsl(var(--primary)/0.6)] backdrop-blur-md">
        <span className="flex items-center gap-2 px-3 font-body text-[0.6rem] uppercase tracking-[0.28em] text-primary/90">
          <Sparkles className="h-3.5 w-3.5" /> Edit
        </span>
        <button
          type="button"
          onClick={onNew}
          className="flex items-center gap-2 rounded-full bg-primary/15 px-4 py-2 font-body text-[0.65rem] uppercase tracking-[0.2em] text-primary transition hover:bg-primary/25"
        >
          <Plus className="h-3.5 w-3.5" /> Entry
        </button>
        <button
          type="button"
          onClick={onLock}
          aria-label="Lock editing"
          className="rounded-full p-2 text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
        >
          <Lock className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}