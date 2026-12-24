import { Dialog, DialogContent } from "@/components/ui/dialog";

export default function ReadingDialog({ entry, onOpenChange }) {
  return (
    <Dialog open={Boolean(entry)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-[1.75rem] border-ink/10 bg-parchment text-ink">
        {entry ? (
          <article className="pt-2">
            <p className="font-body text-[0.6rem] uppercase tracking-[0.3em] text-ink/40">
              {entry.section}
            </p>
            <h2 className="mt-3 font-heading text-4xl font-medium leading-tight tracking-tight text-ink">
              {entry.title}
            </h2>
            <p className="mt-2 font-body text-[0.65rem] uppercase tracking-[0.22em] text-ink/40">
              {new Date(entry.created_date).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC",
              })}
            </p>
            <div className="mt-6 whitespace-pre-line font-body text-base leading-relaxed text-ink/80">
              {entry.body}
            </div>
          </article>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}