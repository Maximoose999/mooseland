import { motion } from "framer-motion";
import { Plus } from "lucide-react";

export default function SectionBlock({ section, editing, onAdd, tools, children }) {
  return (
    <section
      id={section.id}
      className="relative mx-auto w-full max-w-5xl px-6 pb-20 pt-28 md:pb-28 md:pt-32"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="mb-8 flex items-end justify-between gap-6"
      >
        <h1 className="font-heading text-4xl font-medium tracking-tight text-foreground md:text-5xl">
          {section.label}
        </h1>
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

      {tools ? <div className="mb-10">{tools}</div> : null}

      {children}
    </section>
  );
}