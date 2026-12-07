import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { MAX_REVEAL_DURATION_MS } from "../config/designRules";
import { prefersReducedMotion } from "../services/userPreferences";
import { speakAsAdvisor } from "../services/voice";
import {
  ADVISOR_EXPRESSION_BADGE,
  ADVISOR_EXPRESSION_RING,
  ADVISOR_EXPRESSION_GLOW,
  getRoyalAdvisor,
  type AdvisorExpression,
  type RoyalAdvisor,
} from "../data/royalAdvisor";

interface AdvisorReactionProps {
  /** 1-line reaction text shown next to the Royal Advisor portrait. */
  text: string;
  /** "left" tints rose, "right" tints emerald. */
  direction: "left" | "right";
  /** Mapped from the chosen-side stat delta — drives portrait expression. */
  expression?: AdvisorExpression;
  /** Task #26 — the player's chosen Royal Advisor. Defaults to Magnus. */
  advisor?: RoyalAdvisor;
  /** Called when the player dismisses the overlay (tap or auto-timeout). */
  onComplete: () => void;
}

/**
 * Safety auto-advance for the Royal Advisor reaction.
 *
 * The overlay's animation itself is brief (≤ MAX_REVEAL_DURATION_MS, per
 * Design Rule #5 — reveal animations cap at 2.0s). The reading dwell, by
 * contrast, is a *teaching* moment, so it stays on screen until the player
 * taps "Continue", with this generous fallback so an idle tab still
 * advances eventually.
 */
const READING_AUTO_ADVANCE_MS = 12000;

/**
 * Phase 3 — Royal Advisor post-swipe overlay.
 *
 * The Royal Advisor's portrait sits on the left, with an expression badge
 * mapped from the chosen-side stat delta (pleased / worried / exasperated /
 * neutral). The overlay's animation is short (≤2.0s, per Design Rule #5),
 * but the overlay itself stays visible until the player taps "Continue".
 * This is intentional — the reaction text is a teaching moment, not a
 * reward reveal, so players (especially the 10–13 band) get all the time
 * they need to read. A 12-second auto-advance still fires as a safety net
 * for idle tabs.
 */
export function AdvisorReaction({
  text,
  direction,
  expression = "neutral",
  advisor,
  onComplete,
}: AdvisorReactionProps) {
  const reduced = prefersReducedMotion();
  const a = advisor ?? getRoyalAdvisor(null);
  // Cap the entrance animation to the reveal-duration design rule. Reading
  // dwell is gated by tap (or the safety timeout below), not this number.
  const animMs = Math.min(reduced ? 120 : 180, MAX_REVEAL_DURATION_MS);
  const [dismissed, setDismissed] = useState(false);
  // Revision 12: the advisor reads the reaction aloud.
  useEffect(() => {
    speakAsAdvisor(text, a.id);
  }, [text, a.id]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (!dismissed) {
        setDismissed(true);
        onComplete();
      }
    }, READING_AUTO_ADVANCE_MS);
    return () => window.clearTimeout(t);
  }, [onComplete, dismissed]);

  const handleDismiss = () => {
    if (dismissed) return;
    setDismissed(true);
    onComplete();
  };

  const accent =
    direction === "right"
      ? "from-emerald-500/80 to-teal-600/80 border-emerald-300/60"
      : "from-rose-500/80 to-orange-600/80 border-rose-300/60";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: animMs / 1000 }}
      role="status"
      aria-live="polite"
      className={`mx-auto w-full max-w-sm rounded-3xl border-2 bg-gradient-to-br ${accent} shadow-2xl p-4`}
    >
      <div className="flex items-start gap-3">
        <div className="relative shrink-0" aria-hidden>
          <div
            className={`absolute inset-0 rounded-full blur-md bg-gradient-to-br ${ADVISOR_EXPRESSION_GLOW[expression]}`}
          />
          <div
            className={`relative w-12 h-12 rounded-full bg-white/15 ring-2 ${ADVISOR_EXPRESSION_RING[expression]} flex items-center justify-center text-3xl select-none`}
          >
            {a.portraitEmoji}
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-black/60 border border-white/40 flex items-center justify-center text-[10px] font-bold text-white">
              {ADVISOR_EXPRESSION_BADGE[expression]}
            </span>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-white/80 text-[10px] font-bold uppercase tracking-wider">
            {a.name}
          </div>
          <p className="text-white text-sm font-semibold leading-snug mt-0.5">{text}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        className="mt-3 w-full py-2.5 bg-white/15 hover:bg-white/25 text-white rounded-2xl font-black text-sm active:scale-[0.98] transition-transform min-touch"
        aria-label="Continue to consequence"
      >
        Continue →
      </button>
    </motion.div>
  );
}
