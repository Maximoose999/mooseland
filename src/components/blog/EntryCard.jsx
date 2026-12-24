import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function EntryCard({
  entry,
  variant,
  editing,
  onOpen,
  onMoveUp,
  onMoveDown,
  onEdit,
  onDelete,
  canMoveUp,
  canMoveDown,
}) {
  const stone = variant === "politics";

  return (
    <div className="group relative">
      <button
        type="button"
        onClick={() => onOpen(entry)}
        className={cn(
          "block w-full rounded-[1.6rem] border p-6 text-left transition-all duration-500 md:p-7",
          stone
            ? "border-primary/20 bg-stone/85 backdrop-blur-sm hover:border-primary/60 hover:shadow-[0_20px_60px_-24px_hsl(var(--primary)/0.55)]"
            : "border-ink/10 bg-parchment hover:-translate-y-1 hover:shadow-[0_26px_70px_-26px_hsl(var(--forest-glow)/0.6)]"
        )}
      >
        <div className="flex items-baseline justify-between gap-4">
          <h3
            className={cn(
              "font-heading text-2xl font-medium leading-tight tracking-tight md:text-3xl",
              stone ? "text-foreground" : "text-ink"
            )}
          >
            {entry.title}
          </h3>
          <span
            className={cn(
              "shrink-0 font-body text-[0.65rem] uppercase tracking-[0.22em]",
              stone ? "text-primary/70" : "text-ink/45"
            )}
          >
            {formatDate(entry.created_date)}
          </span>
        </div>
        {entry.body ? (
          <p
            className={cn(
              "mt-3 line-clamp-3 font-body text-sm leading-relaxed",
              stone ? "text-muted-foreground" : "text-ink/70"
            )}
          >
            {entry.body}
          </p>
        ) : null}
      </button>

      {editing ? (
        <div className="absolute -top-3 right-4 flex items-center gap-1 rounded-full border border-primary/40 bg-background/90 p-1 shadow-lg backdrop-blur">
          <IconButton label="Move up" disabled={!canMoveUp} onClick={() => onMoveUp(entry)}>
            <ArrowUp className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Move down" disabled={!canMoveDown} onClick={() => onMoveDown(entry)}>
            <ArrowDown className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Edit entry" onClick={() => onEdit(entry)}>
            <Pencil className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Delete entry" onClick={() => onDelete(entry)} danger>
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      ) : null}
    </div>
  );
}

function IconButton({ label, onClick, disabled, danger, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-full p-2 text-foreground/80 transition hover:bg-primary/20 hover:text-primary disabled:cursor-not-allowed disabled:opacity-25",
        danger && "hover:bg-destructive/20 hover:text-destructive"
      )}
    >
      {children}
    </button>
  );
}