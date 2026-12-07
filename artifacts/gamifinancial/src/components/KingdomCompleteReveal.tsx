/**
 * Task #34 — Kingdom-wide completion celebration.
 *
 * Plays exactly once across the lifetime of a save, the moment the player
 * purchases the final tier of the final building (all 8 buildings in
 * `KINGDOM_BUILDINGS` at tier 3). The persisted `kingdomCompleteCelebrated`
 * flag is flipped to true inside `purchaseBuildingTier` the same instant the
 * transient `kingdomCompletePending` is queued, so a refresh during the
 * overlay cannot replay it across sessions.
 *
 * Sequence (motion — under the 2.0s reveal cap):
 *   t=0      backdrop fades in, panel springs up (~280ms)
 *   t=0      gold confetti ring radiates outward (16 pips, ~1.1s)
 *   t=0      crown emoji bounces in with a brief squash
 *   t=+150   "chime" SFX (skipped on tap-through)
 *   t=+650   second "chime" SFX underlines the milestone
 *   t=+1900  auto-dismiss
 *
 * Reduced motion: cut to a static panel for 300ms — no confetti, no spring.
 * SFX still plays (audio is not motion). The headline + supporting copy
 * still convey the milestone.
 *
 * Telemetry: emits `kingdom.completed` on mount with `{ turn,
 * coinsLifetimeSpent }`. Pairs nothing on dismiss — the celebration is
 * one-shot and we don't need a dismiss funnel for it.
 */
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { prefersReducedMotion } from "../services/userPreferences";
import { playSfx } from "../services/audio";
import { track } from "../services/telemetry";

export interface KingdomCompleteRevealProps {
  /** Player's current turn at the moment of completion — fed into telemetry. */
  turn: number;
  /** Lifetime coins spent on building purchases — fed into telemetry. */
  coinsLifetimeSpent: number;
  /** Called when the overlay should be dismissed (auto or on tap). */
  onClose: () => void;
}

// 16 confetti pips arrayed around the panel — emoji-only so we don't need
// any image assets and the radial pattern reads on every theme.
const CONFETTI: Array<{ x: number; y: number; emoji: string; delay: number }> = [
  { x: 0, y: -110, emoji: "✨", delay: 0.0 },
  { x: 42, y: -102, emoji: "🪙", delay: 0.05 },
  { x: 78, y: -78, emoji: "✨", delay: 0.1 },
  { x: 102, y: -42, emoji: "⭐", delay: 0.15 },
  { x: 110, y: 0, emoji: "🪙", delay: 0.2 },
  { x: 102, y: 42, emoji: "✨", delay: 0.25 },
  { x: 78, y: 78, emoji: "⭐", delay: 0.3 },
  { x: 42, y: 102, emoji: "🪙", delay: 0.35 },
  { x: 0, y: 110, emoji: "✨", delay: 0.0 },
  { x: -42, y: 102, emoji: "⭐", delay: 0.05 },
  { x: -78, y: 78, emoji: "🪙", delay: 0.1 },
  { x: -102, y: 42, emoji: "✨", delay: 0.15 },
  { x: -110, y: 0, emoji: "⭐", delay: 0.2 },
  { x: -102, y: -42, emoji: "🪙", delay: 0.25 },
  { x: -78, y: -78, emoji: "✨", delay: 0.3 },
  { x: -42, y: -102, emoji: "⭐", delay: 0.35 },
];

const AUTO_DISMISS_MS = 1900;
const AUTO_DISMISS_MS_REDUCED = 300;

export function KingdomCompleteReveal({
  turn,
  coinsLifetimeSpent,
  onClose,
}: KingdomCompleteRevealProps) {
  const reduced = prefersReducedMotion();
  const fired = useRef(false);

  const close = () => {
    if (fired.current) return;
    fired.current = true;
    onClose();
  };

  useEffect(() => {
    track("kingdom.completed", { turn, coinsLifetimeSpent });

    // SFX — two chimes, slightly spaced, to mark the moment without
    // overlapping. Audio plays in reduced-motion mode too.
    const chime1 = window.setTimeout(() => playSfx("chime"), 150);
    const chime2 = window.setTimeout(() => playSfx("chime"), 650);
    const dismiss = window.setTimeout(close, reduced ? AUTO_DISMISS_MS_REDUCED : AUTO_DISMISS_MS);
    return () => {
      window.clearTimeout(chime1);
      window.clearTimeout(chime2);
      window.clearTimeout(dismiss);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your kingdom is at its peak"
      onClick={close}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <motion.div
        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reduced ? 0 : 0.28, type: "spring", stiffness: 220 }}
        className="relative w-full max-w-sm rounded-3xl border-2 border-yellow-200/80 bg-gradient-to-br from-yellow-500/80 via-amber-600/80 to-amber-900/90 p-8 text-center shadow-[0_0_60px_rgba(253,224,71,0.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative mx-auto w-32 h-32 mb-2 flex items-center justify-center">
          {/* Gold confetti — radial burst of emoji pips. Skipped under
              reduced motion since it's pure flourish; the headline alone
              conveys the milestone in that mode. */}
          {!reduced &&
            CONFETTI.map((c, i) => (
              <motion.span
                key={i}
                aria-hidden
                className="absolute text-xl select-none drop-shadow-[0_0_4px_rgba(253,224,71,0.8)]"
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.3 }}
                animate={{ x: c.x, y: c.y, opacity: [0, 1, 1, 0], scale: 1 }}
                transition={{ duration: 1.1, delay: c.delay, ease: "easeOut" }}
              >
                {c.emoji}
              </motion.span>
            ))}
          {/* Expanding gold halo — frames the crown without competing with
              the confetti. Skipped under reduced motion. */}
          {!reduced ? (
            <motion.span
              aria-hidden
              className="absolute rounded-full border-4 border-yellow-200 shadow-[0_0_28px_rgba(253,224,71,0.85)]"
              style={{ width: 72, height: 72 }}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 1.7, 1.5], opacity: [0, 1, 0.9] }}
              transition={{ duration: 1.0, ease: "easeOut" }}
            />
          ) : null}
          <motion.span
            aria-hidden
            className="relative text-8xl select-none leading-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.4)]"
            initial={reduced ? { y: 0, scale: 1 } : { y: -40, scale: 0.6, rotate: -8 }}
            animate={
              reduced
                ? { y: 0, scale: 1 }
                : { y: [-40, 0, 0], scale: [0.6, 1.2, 1], rotate: [-8, 4, 0] }
            }
            transition={{ duration: reduced ? 0 : 0.55, ease: "easeOut" }}
          >
            👑
          </motion.span>
        </div>

        <div className="text-yellow-100 text-[11px] uppercase tracking-[0.25em] font-black mb-1">
          ★ Kingdom Complete ★
        </div>
        <h2 className="text-white text-2xl font-black leading-tight">
          Your kingdom is at its peak
        </h2>
        <p className="mt-3 text-amber-50/95 text-sm leading-snug px-1">
          All 8 buildings, every tier — maxed. The skyline is yours.
        </p>

        <div className="mt-4 inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-amber-400/25 border border-amber-300/60 text-amber-50 text-xs font-black tabular-nums">
          <span>
            <span aria-hidden>🏗️</span> Turn {turn}
          </span>
          <span className="text-amber-200/60">·</span>
          <span>
            <span aria-hidden>🪙</span> {coinsLifetimeSpent} spent
          </span>
        </div>
      </motion.div>
    </div>
  );
}
