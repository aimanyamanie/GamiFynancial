import { motion, AnimatePresence } from "framer-motion";
import type { StatDelta } from "../types/interactions";
import { formatStatDeltas } from "../services/statDeltaFormatter";

interface StatChangeBurstProps {
  delta: StatDelta;
  visible: boolean;
}

export function StatChangeBurst({ delta, visible }: StatChangeBurstProps) {
  const formatted = formatStatDeltas(delta);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-wrap justify-center gap-2 py-3"
        >
          {formatted.map((d, i) => (
            <motion.div
              key={d.key}
              initial={{ opacity: 0, y: 20, scale: 0.5 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 15,
                delay: i * 0.08,
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-black ${
                d.direction === "up"
                  ? "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40"
                  : "bg-rose-500/25 text-rose-300 border border-rose-400/40"
              }`}
            >
              <span className="select-none">{d.emoji}</span>
              <span>
                {d.direction === "up" ? "↑" : "↓"}{" "}
                {d.direction === "up" ? "+" : ""}
                {d.value}
              </span>
            </motion.div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
