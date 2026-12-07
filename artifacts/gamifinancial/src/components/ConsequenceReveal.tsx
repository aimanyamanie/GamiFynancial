import { motion } from "framer-motion";
import type { StatDelta } from "../types/interactions";
import { StatChangeBurst } from "./StatChangeBurst";

interface ConsequenceRevealProps {
  shortLesson: string;
  statDelta: StatDelta;
  xpGained: number;
  coinsGained: number;
  onContinue: () => void;
}

export function ConsequenceReveal({
  shortLesson,
  statDelta,
  xpGained,
  coinsGained,
  onContinue,
}: ConsequenceRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="flex flex-col gap-4"
    >
      <StatChangeBurst delta={statDelta} visible />

      <div className="flex justify-center gap-3">
        {xpGained > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.4 }}
            className="flex items-center gap-1.5 bg-yellow-400/20 border border-yellow-400/30 rounded-full px-3 py-1.5"
          >
            <span className="select-none">✨</span>
            <span className="text-yellow-300 font-black text-sm">+{xpGained} XP</span>
          </motion.div>
        )}
        {coinsGained > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.5 }}
            className="flex items-center gap-1.5 bg-amber-400/20 border border-amber-400/30 rounded-full px-3 py-1.5"
          >
            <span className="select-none">🪙</span>
            <span className="text-amber-300 font-black text-sm">+{coinsGained}</span>
          </motion.div>
        )}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="bg-white/8 border border-white/15 rounded-2xl px-4 py-3"
      >
        <p className="text-purple-100 text-sm text-center leading-relaxed">
          💡 {shortLesson}
        </p>
      </motion.div>

      <motion.button
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        onClick={onContinue}
        className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-lg text-purple-900 shadow-lg active:scale-95 transition-transform min-touch"
      >
        Continue →
      </motion.button>
    </motion.div>
  );
}
