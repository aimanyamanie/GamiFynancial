import { useState } from "react";
import { motion } from "framer-motion";
import type { AllocationChallenge } from "../types/interactions";
import { ResourceBucket } from "./ResourceBucket";

interface ResourceAllocationChallengeProps {
  challenge: AllocationChallenge;
  onComplete: (allocation: Record<string, number>) => void;
}

const STEP = 5;

export function ResourceAllocationChallenge({
  challenge,
  onComplete,
}: ResourceAllocationChallengeProps) {
  const [allocation, setAllocation] = useState<Record<string, number>>(() =>
    Object.fromEntries(challenge.buckets.map((b) => [b.id, 0]))
  );
  const [confirmed, setConfirmed] = useState(false);

  const totalAllocated = Object.values(allocation).reduce((a, b) => a + b, 0);
  const remaining = challenge.budget - totalAllocated;
  const canConfirm = remaining === 0;

  const handleAdd = (bucketId: string) => {
    if (remaining <= 0) return;
    const add = Math.min(STEP, remaining);
    setAllocation((prev) => ({ ...prev, [bucketId]: (prev[bucketId] ?? 0) + add }));
  };

  const handleRemove = (bucketId: string) => {
    const current = allocation[bucketId] ?? 0;
    if (current <= 0) return;
    const remove = Math.min(STEP, current);
    setAllocation((prev) => ({ ...prev, [bucketId]: (prev[bucketId] ?? 0) - remove }));
  };

  const handleConfirm = () => {
    if (confirmed) return;
    setConfirmed(true);
    onComplete(allocation);
  };

  return (
    <div className="flex flex-col gap-4">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <p className="text-white text-lg font-bold leading-snug">
          {challenge.prompt}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="bg-yellow-400/15 border border-yellow-400/30 rounded-2xl px-4 py-3 flex items-center justify-between"
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl select-none">🪙</span>
          <span className="text-yellow-200 font-bold text-sm">Budget</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-yellow-300 font-black text-lg">
            {remaining}
          </span>
          <span className="text-yellow-200/60 text-xs">
            / {challenge.budget} remaining
          </span>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-3">
        {challenge.buckets.map((bucket, i) => (
          <motion.div
            key={bucket.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.06 }}
          >
            <ResourceBucket
              bucket={bucket}
              allocated={allocation[bucket.id] ?? 0}
              maxBudget={challenge.budget}
              onAdd={() => handleAdd(bucket.id)}
              onRemove={() => handleRemove(bucket.id)}
              disabled={remaining <= 0 && (allocation[bucket.id] ?? 0) === 0}
            />
          </motion.div>
        ))}
      </div>

      <button
        onClick={handleConfirm}
        disabled={!canConfirm}
        className={`w-full py-4 rounded-2xl font-black text-lg transition-all min-touch ${
          canConfirm
            ? "bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95"
            : "bg-white/10 text-white/30 cursor-not-allowed"
        }`}
      >
        {canConfirm ? "Confirm Allocation →" : `Allocate ${remaining} more coins`}
      </button>
    </div>
  );
}
