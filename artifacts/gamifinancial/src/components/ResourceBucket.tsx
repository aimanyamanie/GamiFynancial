import { motion } from "framer-motion";
import type { Bucket } from "../types/interactions";

interface ResourceBucketProps {
  bucket: Bucket;
  allocated: number;
  maxBudget: number;
  onAdd: () => void;
  onRemove: () => void;
  disabled?: boolean;
  status?: "thriving" | "stable" | "cracked" | "critical";
}

export function ResourceBucket({
  bucket,
  allocated,
  maxBudget,
  onAdd,
  onRemove,
  disabled,
  status,
}: ResourceBucketProps) {
  const fillPct = maxBudget > 0 ? (allocated / maxBudget) * 100 : 0;

  const statusClass =
    status === "thriving"
      ? "border-emerald-400/50 shadow-emerald-500/20 shadow-lg"
      : status === "cracked"
        ? "border-amber-400/50 animate-pulse"
        : status === "critical"
          ? "border-rose-400/50 animate-pulse"
          : "border-white/20";

  const emojiScale = 1 + fillPct * 0.008;

  return (
    <div
      className={`bg-white/8 rounded-2xl p-3 border-2 transition-colors ${statusClass}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <motion.span
            animate={{ scale: emojiScale }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
            className="text-2xl select-none"
          >
            {bucket.emoji}
          </motion.span>
          <span className="text-white text-sm font-bold">{bucket.label}</span>
        </div>
        <span className="text-yellow-300 font-black text-sm">{allocated}</span>
      </div>

      <div className="h-2 bg-black/30 rounded-full overflow-hidden mb-2">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, fillPct)}%` }}
          transition={{ duration: 0.3 }}
          className={`h-full rounded-full ${
            status === "cracked" || status === "critical"
              ? "bg-gradient-to-r from-amber-400 to-rose-400"
              : "bg-gradient-to-r from-emerald-400 to-cyan-400"
          }`}
        />
      </div>

      <div className="flex gap-2">
        <button
          onClick={onRemove}
          disabled={disabled || allocated <= 0}
          aria-label={`Remove a coin from ${bucket.label} (currently ${allocated})`}
          className="flex-1 py-2 bg-white/10 border border-white/15 rounded-xl text-white font-bold text-sm active:scale-95 transition-transform disabled:opacity-30 disabled:cursor-not-allowed min-touch"
        >
          −
        </button>
        <button
          onClick={onAdd}
          disabled={disabled}
          aria-label={`Add a coin to ${bucket.label} (currently ${allocated})`}
          className="flex-1 py-2 bg-white/10 border border-white/15 rounded-xl text-white font-bold text-sm active:scale-95 transition-transform disabled:opacity-30 disabled:cursor-not-allowed min-touch"
        >
          +
        </button>
      </div>
    </div>
  );
}
