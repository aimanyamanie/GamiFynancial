/**
 * Phase 4 — Economic News Scroll reveal.
 *
 * Newspaper unfurl animation. Hard-capped at MAX_REVEAL_DURATION_MS (2.0s):
 *   t=0     Rolled scroll appears.
 *   tap     Unfurls (height grow, ≤700ms) → headline fades in (≤300ms).
 *   total   ≤ 1.4s including settle.
 *
 * Reduced-motion: skips unfurl; jumps straight to the open paper.
 */
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { EconomicCondition } from "../data/economicConditions";
import { NEWSPAPER_EDITOR_BYLINE } from "../data/economicConditions";
import { prefersReducedMotion } from "../services/userPreferences";
import { playSfx } from "../services/audio";

export interface NewsScrollRevealProps {
  condition: EconomicCondition;
  headline: string;
  /** How many upcoming cards will carry the bias. */
  biasedCardCount: number;
  onClose: () => void;
  /**
   * Task #42 — when "weekly", the masthead reads "Weekly Royal Briefing"
   * (with optional `weekLabel`) and `amplifierText` is shown as an extra
   * yellow chip below the bias notice. Defaults to "turn" — the legacy
   * turn-based scroll. Both variants share the same animation budget.
   */
  variant?: "turn" | "weekly";
  /** Optional week anchor shown in the masthead, e.g. "Mar 18 2026". */
  weekLabel?: string;
  /** Optional dashboard-side perk-boost description, e.g. "Market Stall +25% this week". */
  amplifierText?: string;
}

export function NewsScrollReveal({
  condition,
  headline,
  biasedCardCount,
  onClose,
  variant = "turn",
  weekLabel,
  amplifierText,
}: NewsScrollRevealProps) {
  const isWeekly = variant === "weekly";
  const reduced = prefersReducedMotion();
  const [opened, setOpened] = useState(reduced);

  useEffect(() => {
    if (opened) playSfx("chime");
  }, [opened]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm">
        {!opened ? (
          <button
            onClick={() => setOpened(true)}
            className="w-full bg-gradient-to-br from-amber-100 to-yellow-200 rounded-3xl p-6 text-amber-900 active:opacity-90 min-touch border-4 border-amber-700/40 shadow-2xl"
          >
            <div className="text-5xl mb-2 select-none" aria-hidden>📜</div>
            <div className="text-base font-black uppercase tracking-wider">
              {isWeekly ? "Weekly Royal Briefing" : "A Royal Gazette Scroll"}
            </div>
            <div className="text-xs mt-1 opacity-80">
              {isWeekly && weekLabel ? `Week of ${weekLabel} · Tap to unfurl` : "Tap to unfurl"}
            </div>
          </button>
        ) : (
          <motion.div
            initial={reduced ? { opacity: 1 } : { scaleY: 0.05, opacity: 0.6 }}
            animate={{ scaleY: 1, opacity: 1 }}
            style={{ transformOrigin: "top center" }}
            transition={{ duration: reduced ? 0.05 : 0.7, ease: "easeOut" }}
            className="bg-gradient-to-b from-amber-50 to-yellow-100 rounded-2xl border-4 border-amber-700/40 p-5 text-amber-950 shadow-2xl"
          >
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduced ? 0.05 : 0.3, delay: reduced ? 0 : 0.55 }}
            >
              <div className="flex items-baseline justify-between text-xs uppercase tracking-widest font-black border-b border-amber-800/30 pb-1 mb-2">
                <span>{isWeekly ? "Weekly Royal Briefing" : "The Royal Gazette"}</span>
                {isWeekly && weekLabel && (
                  <span className="text-[9px] tracking-wider text-amber-700/80">
                    Week of {weekLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-3xl select-none" aria-hidden>{condition.emoji}</span>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider font-bold text-amber-700">
                    Condition: {condition.name}
                  </div>
                  <div className="text-base font-black leading-tight">{headline}</div>
                </div>
              </div>
              <p className="text-sm leading-snug">{condition.summary}</p>
              <div className="mt-3 text-[11px] italic text-amber-800/80 border-t border-amber-800/20 pt-2">
                {NEWSPAPER_EDITOR_BYLINE}
              </div>
              <div className="mt-3 text-[11px] px-2 py-1.5 rounded-lg bg-amber-800/10 border border-amber-800/20">
                Affects the next <strong>{biasedCardCount}</strong> decision
                {biasedCardCount === 1 ? "" : "s"}.
              </div>
              {isWeekly && amplifierText && (
                <div className="mt-2 text-[11px] px-2 py-1.5 rounded-lg bg-yellow-300/30 border border-yellow-700/40 font-bold text-amber-900">
                  ⚡ {amplifierText}
                </div>
              )}
              <button
                onClick={onClose}
                className="mt-4 w-full py-3 rounded-xl bg-amber-800 text-amber-50 font-black text-sm active:opacity-80 min-touch"
              >
                Read & Continue
              </button>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
