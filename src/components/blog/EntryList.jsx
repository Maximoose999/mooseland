import { motion } from "framer-motion";
import EntryCard from "@/components/blog/EntryCard";

export default function EntryList({ section, entries, editing, onOpen, onMove, onEdit, onDelete }) {
  if (entries.length === 0) {
    return <p className="font-body text-sm text-muted-foreground/70">Nothing here yet.</p>;
  }

  return (
    <div className="space-y-6 md:space-y-8">
      {entries.map((entry, index) => (
        <motion.div
          key={entry.id}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: Math.min(index, 6) * 0.06, ease: [0.16, 1, 0.3, 1] }}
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
  );
}