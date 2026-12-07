/**
 * Phase 5 — tuning constants for mini-games and bosses.
 *
 * All numeric knobs live here so the human owner can rebalance without
 * editing component logic. Anything authored content-side (boss copy,
 * scam round text, etc.) lives in `src/data/`.
 */

// ── Coin Catcher mini-game ────────────────────────────────────────────────
/** Total game duration in seconds. The brief hard-codes 20s as the showcase length. */
export const COIN_CATCHER_DURATION_SEC = 20;
/** Earliest turn (1-indexed) the diegetic Hustle Cousin invite can appear. */
export const COIN_CATCHER_FIRST_INVITE_TURN = 8;
/** Random gap between invites — uniform over [min, max] inclusive. */
export const COIN_CATCHER_INVITE_MIN_TURNS = 8;
export const COIN_CATCHER_INVITE_MAX_TURNS = 10;
/** Coins added when the basket catches a coin. */
export const COIN_CATCHER_COIN_VALUE = 5;
/** Coins removed when the basket catches a bill. Score floored at 0. */
export const COIN_CATCHER_BILL_PENALTY = 3;
/** Time between item spawns. */
export const COIN_CATCHER_SPAWN_INTERVAL_MS = 650;
/** How long an item takes to fall from top to bottom. */
export const COIN_CATCHER_FALL_DURATION_MS = 2200;

// ── Boss roster ───────────────────────────────────────────────────────────
/** Default quests-completed-in-world threshold to unlock a boss. */
export const BOSS_QUEST_THRESHOLD = 3;
/** Inflation Hydra unlocks on cross-world progress instead of single-world. */
export const INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD = 10;

// ── Debt Dragon (timed payment-priority puzzle) ───────────────────────────
/** Player has this many seconds to commit to a payment order. */
export const DEBT_DRAGON_TIME_SEC = 90;
/** Need at least this many positions in the optimal order to win. */
export const DEBT_DRAGON_WIN_THRESHOLD = 3;

// ── FOMO Phantom (resist-the-trend swipe gauntlet) ────────────────────────
/** Hearts the player starts with; one bite (impulse buy) costs one heart. */
export const FOMO_PHANTOM_PLAYER_HP = 3;

// ── Scam Shadow (spot-the-red-flag) ───────────────────────────────────────
export const SCAM_SHADOW_ROUNDS = 5;
export const SCAM_SHADOW_PLAYER_HP = 3;

// ── Inflation Hydra (rising-prices reallocation) ──────────────────────────
export const INFLATION_HYDRA_ROUNDS = 4;
/** Need at least this many surviving rounds to defeat the Hydra. */
export const INFLATION_HYDRA_WIN_THRESHOLD = 3;

/**
 * Roll the gap (in turns) until the next Coin Catcher invite. Uniform over
 * [COIN_CATCHER_INVITE_MIN_TURNS - turnsOff, COIN_CATCHER_INVITE_MAX_TURNS - turnsOff].
 *
 * `turnsOff` comes from Workshop's `fasterCoinCatcher` perk (Task B). Floored
 * at 2 turns so a heavily-built kingdom can't grind the invite into a loop.
 * First invite stays at the fixed `COIN_CATCHER_FIRST_INVITE_TURN` so newly
 * onboarded players see Coin Catcher at the same moment regardless of build.
 */
export function rollNextCoinCatcherGap(turnsOff: number = 0): number {
  const off = Math.max(0, Math.floor(turnsOff));
  const min = Math.max(2, COIN_CATCHER_INVITE_MIN_TURNS - off);
  const max = Math.max(min, COIN_CATCHER_INVITE_MAX_TURNS - off);
  return min + Math.floor(Math.random() * (max - min + 1));
}
