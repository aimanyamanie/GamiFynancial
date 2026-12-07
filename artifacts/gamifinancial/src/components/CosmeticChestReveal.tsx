/**
 * Phase 4 — Cosmetic Kingdom Chest reveal.
 *
 * Hard-capped at MAX_REVEAL_DURATION_MS (2.0s). Sequence:
 *   t=0     Closed chest with bounce-in (≤300ms).
 *   tap     Lid lifts (≤450ms) → item rises (≤450ms) → settle (≤300ms).
 *   total   ≤ 1.5s.
 *
 * Reduced-motion: skips lift; jumps to revealed item.
 */
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { CosmeticItem } from "../data/cosmetics";
import { TOTAL_COSMETICS } from "../data/cosmetics";
import { prefersReducedMotion } from "../services/userPreferences";
import { playSfx } from "../services/audio";

export interface CosmeticChestRevealProps {
  item: CosmeticItem;
  isDuplicate: boolean;
  ownedCount: number;
  onClose: () => void;
}

export function CosmeticChestReveal({
  item,
  isDuplicate,
  ownedCount,
  onClose,
}: CosmeticChestRevealProps) {
  const reduced = prefersReducedMotion();
  const [opened, setOpened] = useState(reduced);

  useEffect(() => {
    if (opened) playSfx("chime");
  }, [opened]);

  const slotLabel: Record<string, string> = {
    flag: "Flag",
    banner: "Banner",
    badge: "Badge",
    buildingSkin: "Castle Skin",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-900 border border-white/15 p-5 text-center">
        {!opened ? (
          <>
            <motion.div
              initial={{ scale: 0.85, y: -8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ duration: reduced ? 0.05 : 0.3, type: "spring", stiffness: 220 }}
              className="text-6xl mb-2 select-none"
              aria-hidden
            >
              🧰
            </motion.div>
            <h2 className="text-white text-lg font-black">Cosmetic Kingdom Chest</h2>
            <p className="text-emerald-200 text-sm mt-1">
              A purely visual surprise — zero stat impact.
            </p>
            <p className="text-emerald-300 text-xs mt-2 px-2 py-1.5 rounded-lg bg-black/25 border border-white/10">
              Duplicates simply stay in your collection.
            </p>
            <button
              onClick={() => setOpened(true)}
              className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-emerald-950 font-black text-sm active:opacity-80 min-touch"
            >
              Open the chest →
            </button>
            <button
              onClick={onClose}
              className="mt-2 text-emerald-300 text-xs underline-offset-2 hover:underline"
            >
              Save for later
            </button>
          </>
        ) : (
          <motion.div
            initial={reduced ? { opacity: 1 } : { scale: 0.5, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ duration: reduced ? 0.05 : 0.45, type: "spring", stiffness: 200 }}
          >
            <div className="text-7xl mb-2 select-none" aria-hidden>
              {item.emoji}
            </div>
            <div className="text-white text-xl font-black">{item.name}</div>
            <div className="text-emerald-200 text-[11px] mt-0.5 uppercase tracking-wider font-bold">
              {slotLabel[item.slot] ?? item.slot} • Item of {TOTAL_COSMETICS}
            </div>
            <p className="text-emerald-100 text-sm mt-3 italic leading-snug">
              {item.description}
            </p>
            {isDuplicate && (
              <div className="mt-3 px-3 py-2 rounded-xl bg-yellow-400/20 border border-yellow-300/30 text-yellow-100 text-xs">
                You already had this one — kept in your collection.
              </div>
            )}
            <button
              onClick={onClose}
              className="mt-4 w-full py-3 rounded-xl bg-white/10 border border-white/15 text-white font-bold text-sm active:opacity-80 min-touch"
            >
              Continue
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
