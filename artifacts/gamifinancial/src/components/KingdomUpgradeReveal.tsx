/**
 * Task #15 + Task #31 + Task #33 — Kingdom Upgrade reveal.
 *
 * Shared celebration overlay played after a successful building-tier
 * purchase. Used by both the BuildKingdomScreen grid card and the
 * building detail modal so the in-modal purchase feels as rewarding as
 * the grid purchase (the modal previously closed silently).
 *
 * Sequence (motion — standard build, all under the 2.0s reveal cap):
 *   t=0      backdrop fades in + card springs up (~240ms)
 *   t=0      building emoji bounces down into frame ("lands"), 4 coin
 *            sparks radiate outward, coin-total pill begins ticking
 *   t=0      "thud" SFX — the structure landing on the ground
 *   t=+250   "chime" SFX — the satisfying confirmation on top of the
 *            thud (both stay <= MAX_SFX_DURATION_MS individually)
 *   t=+1300  auto-dismiss via onClose (parent unmounts)
 *
 * First-ever build variant (Task #31):
 *   - Auto-dismiss extended to ~1.9s (still under the 2.0s design cap)
 *     so the player gets a beat longer to absorb their first build.
 *   - 8 sparks instead of 4, with a larger radius.
 *   - "✨ Your first build! ✨" eyebrow above the headline.
 *   - A second chime lands ~600ms in to underline the moment.
 *
 * Maxed variant (Task #33 — tier === 3):
 *   - Tier 3 is the cap for any building; reaching it unlocks the
 *     building's strongest perk and the "★ Maxed" badge on the grid.
 *   - Headline becomes "Tier 3 — Maxed!" with a "★ Pinnacle reached ★"
 *     eyebrow so the moment reads as a milestone, not just an upgrade.
 *   - 8 sparks like first-ever, plus an expanding gold ring behind the
 *     emoji to mark the cap visually.
 *   - Auto-dismiss extended to ~1.9s (still under the 2.0s cap) so the
 *     flourish has time to land.
 *   - A second chime lands ~600ms in to underline the milestone.
 *   - Telemetry: `upgradeReveal.shown` and `upgradeReveal.dismissed`
 *     both carry `maxed: tier === 3` so we can split max-tier reveals
 *     out in the funnel.
 *   - In practice this can't overlap with `firstEver` (a first build
 *     is always T1) but if it did, both eyebrows show — milestone wins
 *     visual emphasis via the gold ring.
 *
 * Coin-total tick-down: the panel shows the player's coin balance
 * counting down from `coinsBefore` → `coinsBefore - cost` so the player
 * sees the price come out of their wallet, not just appear as a flourish.
 *
 * Reduced motion: cut to a static panel for 300ms. No motion, no sparks,
 * no countdown animation — the coin total snaps to its post-purchase
 * value and the panel auto-dismisses. The "Your first build!" eyebrow
 * still appears so the milestone is still acknowledged. We still play
 * the SFX (audio is not motion) so the moment remains audible.
 *
 * Telemetry: emits `upgradeReveal.shown` on mount and
 * `upgradeReveal.dismissed` on close (with `dismissed: "tap" | "auto"`
 * and a measured `durationMs`).
 */
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { lightHaptic, prefersReducedMotion } from "../services/userPreferences";
import { playSfx } from "../services/audio";
import { track } from "../services/telemetry";
import { BuildingSvg } from "./buildingShapes";
import type { BuildingId } from "../data/kingdomBuildings";

export interface KingdomUpgradeRevealProps {
  /** Building id — included in telemetry so the funnel is queryable. */
  buildingId: BuildingId;
  /** Building emoji to celebrate (e.g. "🏪"). */
  emoji: string;
  /** Building name (e.g. "Market Stall"). */
  buildingName: string;
  /** Tier just purchased — 1, 2, or 3. */
  tier: 1 | 2 | 3;
  /** Coins deducted by this purchase, shown ticking out of the wallet. */
  cost: number;
  /**
   * Player's coin balance BEFORE the purchase. The panel ticks this
   * value down to `coinsBefore - cost` so the player sees the price
   * leave their wallet in real time.
   */
  coinsBefore: number;
  /**
   * One-line preview copy for the purchased tier, resolved by the host
   * for the player's active age band. Surfaced as a small panel under
   * the headline so the player sees "what this just bought me".
   */
  tierPreview: string;
  /**
   * True when this is the player's first-ever building purchase. Extends
   * the auto-dismiss timer (still under the 2.0s reveal cap), spawns
   * more sparks, plays a second chime, and adds a "Your first build!"
   * eyebrow above the headline.
   */
  firstEver: boolean;
  /** Called when the reveal should be dismissed (auto or on tap). */
  onClose: () => void;
}

const SPARK_OFFSETS_STANDARD: Array<{ x: number; y: number }> = [
  { x: -60, y: -50 },
  { x: 60, y: -50 },
  { x: -60, y: 50 },
  { x: 60, y: 50 },
];

const SPARK_OFFSETS_FIRST_EVER: Array<{ x: number; y: number }> = [
  { x: -80, y: -60 },
  { x: 80, y: -60 },
  { x: -80, y: 60 },
  { x: 80, y: 60 },
  { x: 0, y: -85 },
  { x: 0, y: 85 },
  { x: -90, y: 0 },
  { x: 90, y: 0 },
];

// Auto-dismiss durations.
//   - Standard: 1300ms (well under MAX_REVEAL_DURATION_MS = 2000).
//   - First-ever / maxed: 1900ms (still under the cap; gives a beat
//     longer so the milestone flourish has time to land).
//   - Reduced motion: 300ms hard cap so accessibility users get the
//     information instantly and aren't forced to wait. Same value for
//     first-ever and maxed — the eyebrow differentiates them visually
//     without extending the timer.
const AUTO_DISMISS_MS_STANDARD = 1300;
const AUTO_DISMISS_MS_EXTENDED = 1900;
const AUTO_DISMISS_MS_REDUCED = 300;

// Coin tick-down duration. Bounded so it always finishes before
// auto-dismiss on the standard path AND respects the reduced-motion
// hard cap by being skipped entirely under reduced motion.
const COIN_TICK_MS = 600;

export function KingdomUpgradeReveal({
  buildingId,
  emoji,
  buildingName,
  tier,
  cost,
  coinsBefore,
  tierPreview,
  firstEver,
  onClose,
}: KingdomUpgradeRevealProps) {
  const reduced = prefersReducedMotion();
  // Task #33 — Tier 3 is the cap; treat it as a milestone reveal.
  const maxed = tier === 3;
  const headline = maxed
    ? "Tier 3 — Maxed!"
    : tier === 1
      ? "Built!"
      : `Upgraded to Tier ${tier}!`;
  // First-ever and maxed both deserve the bigger spark pattern.
  const sparks = firstEver || maxed ? SPARK_OFFSETS_FIRST_EVER : SPARK_OFFSETS_STANDARD;
  // Both milestone variants share the extended dwell.
  const extended = firstEver || maxed;
  const dismissMs = reduced
    ? AUTO_DISMISS_MS_REDUCED
    : extended
      ? AUTO_DISMISS_MS_EXTENDED
      : AUTO_DISMISS_MS_STANDARD;
  const coinsAfter = coinsBefore - cost;

  // Wallet-tick state — eased from coinsBefore → coinsAfter using
  // requestAnimationFrame so the displayed total visibly drops during
  // the reveal. Under reduced motion we skip straight to the final
  // value to honour the ≤300ms total budget.
  const [displayCoins, setDisplayCoins] = useState<number>(
    reduced ? coinsAfter : coinsBefore,
  );

  // Mount time + how the reveal closed are needed by the dismissed event
  // so we can measure "did the player tap through or watch the moment?".
  const mountedAt = useRef<number>(Date.now());
  const dismissReason = useRef<"auto" | "tap">("auto");
  const fired = useRef(false);

  const close = () => {
    if (fired.current) return;
    fired.current = true;
    track("upgradeReveal.dismissed", {
      buildingId,
      tier,
      firstEver,
      maxed,
      durationMs: Date.now() - mountedAt.current,
      dismissed: dismissReason.current,
    });
    onClose();
  };

  const onTap = () => {
    dismissReason.current = "tap";
    close();
  };

  useEffect(() => {
    track("upgradeReveal.shown", { buildingId, tier, firstEver, maxed });

    // SFX sequence — the structure thud lands first (building hitting
    // the ground) followed by the soft chime confirmation. Audio plays
    // in both motion and reduced-motion modes since it's not visual
    // motion and carries the celebratory information.
    playSfx("thud");

    // Task #40 — haptic buzz synced with the thud so the landing feels
    // physical on mobile. Single short pulse (no pattern that could
    // overlap with the chime). First-ever / maxed milestones get a
    // slightly longer single buzz to underline the moment. Skipped
    // entirely under reduced motion (a vibration IS motion the user
    // can feel). lightHaptic() additionally honours the global mute
    // toggle and silently no-ops on browsers without navigator.vibrate.
    if (!reduced) {
      lightHaptic(extended ? 35 : 18);
    }
    const chimeT = window.setTimeout(() => playSfx("chime"), 250);
    let chime2T: number | undefined;
    // First-ever and maxed both get a second chime to underline the moment.
    if (firstEver || maxed) {
      chime2T = window.setTimeout(() => playSfx("chime"), 600);
    }

    // Coin countdown — only run the eased tick under non-reduced motion;
    // otherwise the displayed value already snapped to `coinsAfter` in
    // the initial useState.
    let rafId: number | null = null;
    if (!reduced && cost > 0) {
      const start = performance.now();
      const from = coinsBefore;
      const to = coinsAfter;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / COIN_TICK_MS);
        // easeOutCubic for a "money settling" feel
        const eased = 1 - Math.pow(1 - t, 3);
        const value = Math.round(from + (to - from) * eased);
        setDisplayCoins(value);
        if (t < 1) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    const dismissT = window.setTimeout(close, dismissMs);
    return () => {
      window.clearTimeout(dismissT);
      window.clearTimeout(chimeT);
      if (chime2T !== undefined) window.clearTimeout(chime2T);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${buildingName} ${headline}`}
      onClick={onTap}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reduced ? 0 : 0.24, type: "spring", stiffness: 240 }}
        className={`relative w-full max-w-xs rounded-3xl border p-6 text-center shadow-2xl ${
          maxed
            ? "bg-gradient-to-br from-yellow-500/70 to-amber-900/85 border-yellow-200/70"
            : firstEver
              ? "bg-gradient-to-br from-amber-600/70 to-orange-900/80 border-amber-200/60"
              : "bg-gradient-to-br from-amber-700/60 to-amber-900/70 border-amber-300/40"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative mx-auto w-24 h-24 mb-3 flex items-center justify-center">
          {/* Task #33 — maxed gold ring. Expanding halo behind the
              emoji that marks reaching the cap. Skipped under reduced
              motion (no motion budget) — the eyebrow + headline still
              convey the milestone. */}
          {maxed && !reduced ? (
            <motion.span
              aria-hidden
              className="absolute rounded-full border-4 border-yellow-300 shadow-[0_0_24px_rgba(253,224,71,0.7)]"
              style={{ width: 64, height: 64 }}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: [0.4, 1.6, 1.4], opacity: [0, 1, 0.85] }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
          ) : null}
          {!reduced &&
            sparks.map((o, i) => (
              <motion.span
                key={i}
                aria-hidden
                className="absolute text-2xl select-none"
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                animate={{ x: o.x, y: o.y, opacity: [0, 1, 0], scale: 1 }}
                transition={{
                  duration: firstEver ? 1.2 : 0.9,
                  delay: 0.15 + i * 0.04,
                  ease: "easeOut",
                }}
              >
                🪙
              </motion.span>
            ))}
          {/* Task #36 — silhouette morph. Stacks the previous-tier
              silhouette (or a ghost for first build) under the new-tier
              silhouette and crossfades old→new while the new one drops
              in. The result: the player visually sees their building
              evolve into its upgraded form, rather than just an emoji
              landing. Under reduced motion both layers snap into place
              with no animation — the new tier wins via z-index. */}
          <div
            aria-hidden
            className="relative flex items-center justify-center"
            style={{ width: 112, height: 112 }}
          >
            {/* Previous-tier (or ghost) silhouette — fades out as the
                new tier lands on top. tier===1 uses tier 0 (ghost) so
                the morph reads as "empty plot → built". */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              initial={reduced ? { opacity: 0 } : { opacity: 1, scale: 1 }}
              animate={
                reduced
                  ? { opacity: 0 }
                  : { opacity: [1, 1, 0], scale: [1, 1.08, 0.9] }
              }
              transition={{ duration: reduced ? 0 : 0.55, ease: "easeOut" }}
            >
              <BuildingSvg
                id={buildingId}
                tier={(tier - 1) as 0 | 1 | 2}
                size={112}
              />
            </motion.div>
            {/* New-tier silhouette — drops in from above and settles. */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              initial={reduced ? { y: 0, scale: 1, opacity: 1 } : { y: -50, scale: 0.55, opacity: 0 }}
              animate={
                reduced
                  ? { y: 0, scale: 1, opacity: 1 }
                  : { y: [-50, 0, 0], scale: [0.55, 1.18, 1], opacity: [0, 1, 1] }
              }
              transition={{ duration: reduced ? 0 : 0.55, delay: reduced ? 0 : 0.18, ease: "easeOut" }}
            >
              <BuildingSvg id={buildingId} tier={tier} size={112} />
            </motion.div>
          </div>
        </div>

        {/* Task #33 — maxed eyebrow. Sits above the headline so the
            milestone is named, not just hinted at by the ring + sparks.
            Rendered alongside the first-ever eyebrow on the off-chance
            both apply (currently impossible — a first build is always
            T1 — but coded defensively). */}
        {maxed ? (
          <div className="text-yellow-200 text-[10px] uppercase tracking-[0.2em] font-black mb-1">
            ★ Pinnacle reached ★
          </div>
        ) : null}
        {firstEver ? (
          <div className="text-amber-300 text-[10px] uppercase tracking-[0.2em] font-black mb-1">
            ✨ Your first build! ✨
          </div>
        ) : null}

        <div className="text-amber-100 text-[10px] uppercase tracking-[0.2em] font-bold">
          {buildingName}
        </div>
        <div className="text-white text-xl font-black mt-0.5">{headline}</div>

        <div className="mt-3 text-amber-50/90 text-xs leading-snug px-1">
          {tierPreview}
        </div>

        {/* Coin-total tick-down. Shows the player's wallet draining in
            real time so the cost FEELS like coins leaving their pocket.
            Under reduced motion the value snaps to coinsAfter, so the
            information is still present but the motion budget is honoured. */}
        <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/25 border border-amber-300/50 text-amber-50 text-xs font-black tabular-nums">
          <span aria-hidden>🪙</span>
          <span aria-label={`Coins remaining: ${coinsAfter}`}>{displayCoins}</span>
          <span className="text-amber-200/80">(−{cost})</span>
        </div>
      </motion.div>
    </div>
  );
}
