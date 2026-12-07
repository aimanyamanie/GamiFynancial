/**
 * Phase 5 — Hustle Cousin diegetic invite to the Coin Catcher mini-game.
 *
 * Per the brief, the mini-game NEVER appears unsolicited — every invocation
 * is gated behind this card so the player understands the in-fiction reason
 * the burst is happening, and so "Not now" is always visible and equally
 * weighted with "Let's go".
 */
import { motion } from "framer-motion";
import type { AgeBand } from "../data/avatars";
import { COIN_CATCHER_RULES, HUSTLE_COUSIN_INVITE } from "../data/coinCatcher";
import { prefersReducedMotion } from "../services/userPreferences";

interface Props {
  ageBand: AgeBand;
  onAccept: () => void;
  onDecline: () => void;
}

export function HustleCousinInvite({ ageBand, onAccept, onDecline }: Props) {
  const reduced = prefersReducedMotion();
  const copy = HUSTLE_COUSIN_INVITE[ageBand];
  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0.15 : 0.35 }}
      className="max-w-sm w-full bg-gradient-to-br from-amber-900/60 to-orange-900/60 border-2 border-amber-300/40 rounded-3xl p-5 shadow-2xl"
    >
      <div className="flex items-center gap-3 mb-3">
        <span className="text-4xl select-none" aria-hidden>💼</span>
        <div>
          <div className="text-amber-100 text-[10px] uppercase tracking-wider font-black">
            Hustle Cousin
          </div>
          <div className="text-white font-black text-lg">{copy.hook}</div>
        </div>
      </div>
      <p className="text-amber-50 text-sm leading-relaxed mb-4">{copy.pitch}</p>
      <div className="flex items-center gap-2 text-xs text-amber-200/80 mb-4">
        <span>⏱ {COIN_CATCHER_RULES.durationSec}s</span>
        <span>•</span>
        <span>🪙 +{COIN_CATCHER_RULES.coinValue} per catch</span>
        <span>•</span>
        <span>📃 −{COIN_CATCHER_RULES.billPenalty} per bill</span>
      </div>
      <div className="flex gap-2">
        <button
          onClick={onDecline}
          aria-label="Decline Hustle Cousin's Coin Catcher invite"
          className="flex-1 py-3 bg-white/10 border border-white/20 rounded-2xl text-white/90 font-bold text-sm active:scale-95 transition-transform min-touch"
        >
          Not now
        </button>
        <button
          onClick={onAccept}
          aria-label="Accept Hustle Cousin's Coin Catcher invite"
          className="flex-1 py-3 bg-amber-400/90 text-amber-950 rounded-2xl font-black text-sm active:scale-95 transition-transform min-touch"
        >
          Let's go →
        </button>
      </div>
    </motion.div>
  );
}
