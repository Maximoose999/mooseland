import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import EntryCard from "@/components/blog/EntryCard";

export default function SectionBlock({ section, entries, editing, onOpen, onMove, onEdit, onDelete, onAdd }) {
  return (
    <section id={section.id} className="relative mx-auto w-full max-w-5xl scroll-mt-24 px-6 py-20 md:py-28">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10 flex items-end justify-between gap-6"
      >
        <h2 className="font-heading text-4xl font-medium tracking-tight text-foreground md:text-5xl">
          {section.label}
        </h2>
        {editing ? (
          <button
            type="button"
            onClick={() => onAdd(section.id)}
            className="flex items-center gap-2 rounded-full border border-primary/40 px-4 py-2 font-body text-[0.65rem] uppercase tracking-[0.22em] text-primary transition hover:bg-primary/15"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        ) : null}
      </motion.div>

      {entries.length === 0 ? (
        <p className="font-body text-sm text-muted-foreground/70">Nothing here yet.</p>
      ) : (
        <div className="space-y-6 md:space-y-8">
          {entries.map((entry, index) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.8, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
              className={index % 2 === 1 ? "md:ml-auto md:w-[86%]" : "md:w-[86%]"}
            >
              <EntryCard
                entry={entry}
                variant={section.id}
                editing={editing}
                onOpen={onOpen}
                onMoveUp={(item) => onMove(item, -1)}
                onMoveDown={(item) => onMove(item, 1)}
                onEdit={onEdit}
                onDelete={onDelete}
                canMoveUp={index > 0}
                canMoveDown={index < entries.length - 1}
              />
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}