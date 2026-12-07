import { motion } from "framer-motion";
import { impulseScoreToVisuals } from "../data/impulseMonster";
import { prefersReducedMotion } from "../services/userPreferences";

interface ImpulseMonsterMascotProps {
  /** Cumulative impulse score from PlayerState (0–100). */
  score: number;
  /** Optional click handler so the mascot can lead to a "What's this?" panel. */
  onClick?: () => void;
  /** When set, the mascot shows an unread-dot badge (cleared on panel open). */
  hasUnread?: boolean;
  /**
   * Bumps a brief wobble animation. Pass the latest `lastImpulseEvent.seq`
   * here — when it changes the mascot does a one-shot wobble (no-op when
   * reduced-motion is on).
   */
  wobbleKey?: number;
}

/**
 * Phase 3 — persistent dashboard mascot for the Impulse Monster.
 *
 * Lives in the bottom-right corner. Size + saturation interpolate over the
 * cumulative impulse score so the player can read their current discipline at
 * a glance. Always visible (even at score 0) so it satisfies the "appears in
 * first 10 cards" acceptance criterion — the player sees it before any swipe.
 */
export function ImpulseMonsterMascot({
  score,
  onClick,
  hasUnread = false,
  wobbleKey,
}: ImpulseMonsterMascotProps) {
  const reduced = prefersReducedMotion();
  const v = impulseScoreToVisuals(score);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={`Impulse Monster — ${v.moodLabel} (score ${Math.round(score)})${hasUnread ? ", new reaction" : ""}. Tap for details.`}
      title={`Impulse Monster: ${v.moodLabel}`}
      animate={
        reduced
          ? { scale: v.scale, rotate: 0 }
          : {
              scale: [v.scale, v.scale * 1.03, v.scale],
              rotate: 0,
            }
      }
      transition={
        reduced
          ? { duration: 0.2 }
          : { duration: 2.4 + (1 - v.glowOpacity) * 1.5, repeat: Infinity, ease: "easeInOut" }
      }
      className="fixed bottom-4 right-4 z-30 w-16 h-16 rounded-full flex items-center justify-center select-none active:scale-95 transition-transform"
      style={{
        background: `radial-gradient(circle, rgba(217,70,239,${v.glowOpacity}) 0%, rgba(217,70,239,0) 70%)`,
        filter: `saturate(${v.saturation}%)`,
      }}
    >
      <motion.span
        key={reduced ? undefined : wobbleKey}
        initial={reduced ? false : { rotate: 0 }}
        animate={
          reduced
            ? undefined
            : { rotate: [0, -12, 10, -6, 4, 0] }
        }
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="text-4xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
        aria-hidden
      >
        👾
      </motion.span>
      {hasUnread && (
        <span
          aria-hidden
          className="absolute top-0 right-0 w-3.5 h-3.5 rounded-full bg-fuchsia-400 border-2 border-purple-950 shadow-md animate-pulse"
        />
      )}
    </motion.button>
  );
}
