/**
 * Phase 4 — Advisor Pack reveal overlay.
 *
 * Animation budget: hard-capped at MAX_REVEAL_DURATION_MS (2.0s). The
 * reveal sequence is:
 *   t=0     Sealed envelope visible, "Tap to open" affordance.
 *   tap     Envelope flips (≤450ms) → card slides up (≤450ms).
 *   total   ≤ 1.6s including the small bounce settle.
 *
 * Reduced-motion: skips the flip; jumps to the revealed card immediately.
 *
 * Per design rule #2 the "guaranteed minimum" copy is shown BEFORE the
 * player taps to open ("Duplicates auto-convert to 25 coins").
 */
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { AdvisorCard } from "../data/advisors";
import {
  DUPLICATE_ADVISOR_COIN_VALUE,
  TOTAL_ADVISORS,
} from "../data/advisors";
import type { AgeBand } from "../data/avatars";
import { prefersReducedMotion } from "../services/userPreferences";
import { playSfx } from "../services/audio";

export interface AdvisorPackRevealProps {
  /** The card the pack will reveal. Picked deterministically before mount. */
  award: AdvisorCard;
  /** True if the player already owns this advisor — drives the duplicate UI. */
  isDuplicate: boolean;
  /** For showing the band-appropriate principle line. */
  ageBand: AgeBand;
  /** Cards owned (including this one if added). */
  ownedCount: number;
  /** Called once the player dismisses the reveal. */
  onClose: () => void;
  /** Revision 6: the player already tapped "Open the pack" in the tutorial. */
  startOpened?: boolean;
}

export function AdvisorPackReveal({
  award,
  isDuplicate,
  ageBand,
  ownedCount,
  onClose,
  startOpened = false,
}: AdvisorPackRevealProps) {
  const reduced = prefersReducedMotion();
  const [opened, setOpened] = useState(reduced || startOpened); // skip animation if reduced or already opened

  useEffect(() => {
    if (!opened) return;
    playSfx("chime");
    if (!isDuplicate) return;
    const delay = reduced ? 120 : 600;
    const t = window.setTimeout(() => playSfx("coin"), delay);
    return () => window.clearTimeout(t);
  }, [opened, isDuplicate, reduced]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-br from-indigo-900 to-violet-900 border border-white/15 p-5">
        {!opened ? (
          <div className="text-center">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: reduced ? 0.05 : 0.25 }}
              className="text-6xl mb-3 select-none"
              aria-hidden
            >
              ✉️
            </motion.div>
            <h2 className="text-white text-lg font-black">Card Pack</h2>
            <p className="text-purple-200 text-sm mt-1">
              You earned a Council Card.
            </p>
            {/* Visible guaranteed minimum (rule #2). */}
            <p className="text-purple-300 text-xs mt-2 px-2 py-1.5 rounded-lg bg-black/25 border border-white/10">
              Duplicates auto-convert to <strong>{DUPLICATE_ADVISOR_COIN_VALUE} coins</strong>.
            </p>
            <button
              onClick={() => setOpened(true)}
              className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-950 font-black text-sm active:opacity-80 min-touch"
            >
              Open the pack →
            </button>
            <button
              onClick={onClose}
              className="mt-2 text-purple-300 text-xs underline-offset-2 hover:underline"
            >
              Save for later
            </button>
          </div>
        ) : (
          <AnimatePresence>
            <motion.div
              key={award.id}
              initial={reduced ? { opacity: 1 } : { rotateY: -180, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              transition={{ duration: reduced ? 0.05 : 0.45, ease: "easeOut" }}
              className="text-center"
            >
              <div className="text-6xl mb-2 select-none" aria-hidden>
                {award.emoji}
              </div>
              <div className="text-white text-xl font-black">{award.name}</div>
              {/* Per rule #3, neutral "N of 12" labelling only — no tier words. */}
              <div className="text-purple-300 text-[11px] mt-0.5 uppercase tracking-wider font-bold">
                Card #{ownedCount} of {TOTAL_ADVISORS}
              </div>
              <p className="text-purple-100 text-sm mt-3 italic leading-snug">
                "{award.principle[ageBand]}"
              </p>
              <div className="mt-3 text-[11px] text-purple-200 px-2 py-1.5 rounded-lg bg-black/25 border border-white/10">
                <span className="font-bold">Bonus while equipped:</span> {award.buff.flavor}
              </div>

              {isDuplicate && (
                <motion.div
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: reduced ? 0.05 : 0.35, delay: reduced ? 0 : 0.4 }}
                  className="mt-3 px-3 py-2 rounded-xl bg-yellow-400/20 border border-yellow-300/30 text-yellow-100 text-xs"
                >
                  {award.name} already advises you — converted to{" "}
                  <strong>{DUPLICATE_ADVISOR_COIN_VALUE} coins</strong>.
                </motion.div>
              )}

              <button
                onClick={onClose}
                className="mt-4 w-full py-3 rounded-xl bg-white/10 border border-white/15 text-white font-bold text-sm active:opacity-80 min-touch"
              >
                Continue
              </button>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
