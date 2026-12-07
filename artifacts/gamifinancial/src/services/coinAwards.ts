import { track } from "./telemetry";
import { playSfx } from "./audio";

/**
 * Source label for every coin award in the game. Threaded through the
 * `awardCoins` helper so telemetry can tell us where coins came from and so
 * Task C (onboarding patch) can render a "+5 🪙 (swipe)" floating tooltip on
 * every award without a second pass through call sites.
 *
 * Add new sources here as new perk types or earn paths are introduced.
 */
export type CoinAwardSource =
  | "swipe"
  | "quest"
  | "event"
  | "allocation"
  | "dialogue"
  | "boss"
  | "boss.impulse"
  | "minigame.coinCatcher"
  | "story.completion"
  | "advisor.duplicate"
  | "starter"
  | "passive"
  | "building.refund";

/**
 * Coin balance thresholds tracked for tuning analysis.
 * Fires `coins.threshold.crossed` once when the balance crosses each boundary
 * upward. Used to answer "how long does it take a new player to feel rich
 * enough to build their first building?" — a question the v3 patch is
 * specifically optimising for.
 */
export const COIN_THRESHOLDS: readonly number[] = [100, 250, 500, 1000, 2500];

// ─── v3 Task C — Coin Award event bus ──────────────────────────────────────
// Rather than thread a `lastCoinAward` field through every setState in
// GameContext (12+ call sites), we publish each award on a lightweight in-
// process bus. `CoinAwardToast` subscribes on mount and renders the most
// recent award as a fading tooltip. Keeping the bus inside the service
// where awardCoins lives means a new earn path automatically gets the
// toast + SFX without anyone remembering to wire them up.

export interface CoinAwardEventDetail {
  amount: number;
  source: CoinAwardSource;
  /** Monotonic id — bumps on every emit so re-emits with the same payload still re-trigger UI. */
  seq: number;
  /** Optional building IDs for `source === "passive"`, used to render building names in the toast. */
  passiveBuildingIds?: readonly string[];
}

type CoinAwardListener = (d: CoinAwardEventDetail) => void;
const coinAwardListeners = new Set<CoinAwardListener>();
let coinAwardSeq = 0;

export function subscribeCoinAward(handler: CoinAwardListener): () => void {
  coinAwardListeners.add(handler);
  return () => {
    coinAwardListeners.delete(handler);
  };
}

/**
 * Public emit — usually you don't call this directly; `awardCoins` calls it
 * internally for any positive award. Tutorial's "starter grant" calls it
 * directly because it routes coins via the same path but wants the toast
 * label to read "royal starter gift".
 */
export function emitCoinAward(
  amount: number,
  source: CoinAwardSource,
  passiveBuildingIds?: readonly string[],
): void {
  if (!Number.isFinite(amount) || amount <= 0) return;
  coinAwardSeq++;
  const detail: CoinAwardEventDetail = { amount, source, seq: coinAwardSeq, passiveBuildingIds };
  // Side effects: SFX + telemetry. Audio is no-op on SSR / when muted.
  playSfx("coinAward");
  track("coin.award", { amount, source });
  for (const fn of coinAwardListeners) {
    try {
      fn(detail);
    } catch {
      // Listener errors must not break the award path.
    }
  }
}

/**
 * Result of a coin award. Spreading this onto `player` updates both the
 * current balance AND the lifetime-earned counter in one shot, which is
 * the contract the v5 schema relies on (`coinsLifetimeEarned` must never
 * decrease and must equal the sum of every positive award since save start
 * or migration backfill).
 */
export interface CoinAwardResult {
  coins: number;
  coinsLifetimeEarned: number;
}

/**
 * Central coin-award helper. Returns BOTH the new balance and the new
 * lifetime-earned total so call sites cannot accidentally update one and
 * forget the other.
 *
 * Behaviour:
 *  - Non-positive or non-finite `amount`: returns the inputs unchanged
 *    (defensive; matches the legacy `Math.max(0, ...)` guard at every call
 *    site). In that case neither `coins` nor `coinsLifetimeEarned` move.
 *  - Emits `coins.threshold.crossed` once for each {100, 250, 500, 1000, 2500}
 *    boundary crossed on this single award.
 *  - The `source` label is opaque to the helper itself — it is included in
 *    the telemetry payload and will be surfaced as a tooltip in Task C
 *    (`CoinAwardToast`).
 *
 * NOTE: the return shape `{ coins, coinsLifetimeEarned }` is deliberately
 * a Pick of PlayerState so callers can spread it directly into a player
 * update, e.g. `player: { ...prev.player, ...award, level: newLevel }`.
 */
export function awardCoins(
  currentCoins: number,
  currentLifetimeEarned: number,
  amount: number,
  source: CoinAwardSource,
): CoinAwardResult {
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      coins: currentCoins,
      coinsLifetimeEarned: currentLifetimeEarned,
    };
  }
  const next = currentCoins + amount;
  for (const threshold of COIN_THRESHOLDS) {
    if (currentCoins < threshold && next >= threshold) {
      track("coins.threshold.crossed", {
        threshold,
        source,
        balance: next,
      });
    }
  }
  // v3 Task C — fire the toast + SFX bus. Skipping `passive` here so
  // `tickPassiveIncome` can emit ONCE with the full building-id list (rather
  // than one toast per building) by calling `emitCoinAward` directly and
  // passing `amount: 0` to this helper. All other call sites get a free
  // toast + SFX with no extra wiring.
  if (source !== "passive") {
    emitCoinAward(amount, source);
  }
  return {
    coins: next,
    coinsLifetimeEarned: currentLifetimeEarned + amount,
  };
}
