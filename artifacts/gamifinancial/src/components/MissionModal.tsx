/**
 * v3 Task B — Mission Modal.
 *
 * Lightweight progression dialog the player opens from the dashboard's
 * Mission pill. Surfaces the two top-level long-arc counters (buildings
 * built, advisors collected) plus a one-line nudge toward the next step
 * the player can take. Deliberately *not* a tutorial — it's a glanceable
 * "what am I working toward" panel for players returning after a break.
 *
 * Design rules:
 *   - No tier vocabulary ("rare/epic/legendary").
 *   - All copy reads the same across age bands.
 *   - Respects reduced motion (no entrance animation when set).
 *   - One CTA only (Close). The modal is informational, not a funnel.
 */
import { motion } from "framer-motion";
import { prefersReducedMotion } from "../services/userPreferences";

export interface MissionModalProps {
  buildingsBuilt: number;
  buildingsTotal: number;
  advisorsCollected: number;
  advisorsTotal: number;
  /** Whether the player has any income-bearing building tiers. */
  hasPassiveIncome: boolean;
  /** Most recent passive-income amount, surfaced when > 0. */
  lastPassiveAmount: number;
  onClose: () => void;
}

export function MissionModal({
  buildingsBuilt,
  buildingsTotal,
  advisorsCollected,
  advisorsTotal,
  hasPassiveIncome,
  lastPassiveAmount,
  onClose,
}: MissionModalProps) {
  const rm = prefersReducedMotion();
  // Pick a single nudge based on whichever lane has further to go. Buildings
  // weighted more heavily — they're the gameplay-affecting upgrade lane,
  // advisor collection is the social/RNG lane.
  const buildingsRatio = buildingsBuilt / buildingsTotal;
  const advisorsRatio = advisorsCollected / advisorsTotal;
  let nudge: string;
  if (buildingsBuilt === 0) {
    nudge = "Tap “Build & Earn” to spend coins on your first building.";
  } else if (buildingsRatio < advisorsRatio) {
    nudge = "Keep building — each tier unlocks a small permanent perk.";
  } else if (advisorsCollected === 0) {
    nudge = "Keep playing — a Card Pack arrives every 5 turns.";
  } else {
    nudge = "You’re on track. Keep ruling.";
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={rm ? false : { opacity: 0, scale: 0.96, y: 8 }}
        animate={rm ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: rm ? 0 : 0.18 }}
        className="w-full max-w-sm rounded-2xl bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900 border border-white/15 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 mb-3">
          <span className="text-3xl select-none leading-none" aria-hidden>🏰</span>
          <div className="min-w-0 flex-1">
            <h2
              id="mission-modal-title"
              className="text-white font-black text-base leading-tight"
            >
              Your Mission
            </h2>
            <p className="text-purple-300 text-[11px] mt-0.5 leading-snug">
              Grow your kingdom. Build all 8 buildings. Collect all 12 Council Cards.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 mb-4">
          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span aria-hidden className="text-lg">🏗️</span>
                <span className="text-white text-sm font-bold">Buildings</span>
              </div>
              <span className="text-amber-200 text-sm font-black tabular-nums">
                {buildingsBuilt} / {buildingsTotal}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400/80"
                style={{ width: `${Math.min(100, buildingsRatio * 100)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span aria-hidden className="text-lg">🎴</span>
                <span className="text-white text-sm font-bold">Council Cards</span>
              </div>
              <span className="text-emerald-200 text-sm font-black tabular-nums">
                {advisorsCollected} / {advisorsTotal}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400/80"
                style={{ width: `${Math.min(100, advisorsRatio * 100)}%` }}
              />
            </div>
          </div>

          {hasPassiveIncome && (
            <div className="rounded-xl bg-yellow-400/10 border border-yellow-300/30 px-3 py-2 text-yellow-100 text-[11px] leading-snug">
              <span aria-hidden>🪙</span>{" "}
              Your kingdom earned{" "}
              <span className="font-black">{lastPassiveAmount}</span> coins
              last turn from owned buildings.
            </div>
          )}
        </div>

        <div className="rounded-xl bg-indigo-500/15 border border-indigo-300/30 px-3 py-2 text-indigo-100 text-[12px] leading-snug mb-4">
          {nudge}
        </div>

        <button
          onClick={onClose}
          className="w-full px-4 py-2.5 rounded-xl bg-white/15 border border-white/20 text-white text-sm font-black active:opacity-80 min-touch"
        >
          Close
        </button>
      </motion.div>
    </div>
  );
}
