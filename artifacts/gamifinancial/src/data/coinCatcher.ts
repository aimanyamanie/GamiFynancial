/**
 * Phase 5 — Coin Catcher mini-game data.
 *
 * Numeric tuning lives in `src/config/phase5Tuning.ts`. This module exposes
 * the diegetic Hustle Cousin invite copy (per age band) and a frozen rules
 * snapshot so components can render the headline numbers without re-importing
 * every constant.
 */
import {
  COIN_CATCHER_BILL_PENALTY,
  COIN_CATCHER_COIN_VALUE,
  COIN_CATCHER_DURATION_SEC,
  COIN_CATCHER_FALL_DURATION_MS,
  COIN_CATCHER_SPAWN_INTERVAL_MS,
} from "../config/phase5Tuning";
import type { AgeBand } from "./avatars";

export interface HustleCousinInviteCopy {
  hook: string;
  pitch: string;
}

export const HUSTLE_COUSIN_INVITE: Record<AgeBand, HustleCousinInviteCopy> = {
  "10-13": {
    hook: "Coin scramble?",
    pitch:
      "Hustle Cousin tossed a bag of coins in the air. Catch as many as you can in 20 seconds. Skip the bills — those are his.",
  },
  "14-17": {
    hook: "Quick side hustle?",
    pitch:
      "Hustle Cousin needs an extra pair of hands. Catch the coins, dodge his unpaid bills. 20 seconds. You keep what you catch.",
  },
  "18-20": {
    hook: "Got 20 seconds?",
    pitch:
      "Hustle Cousin's running a coin-toss bet. Catch coins for spending money, miss the bills he forgot to pay. Net positive only.",
  },
};

export const COIN_CATCHER_RULES = {
  durationSec: COIN_CATCHER_DURATION_SEC,
  coinValue: COIN_CATCHER_COIN_VALUE,
  billPenalty: COIN_CATCHER_BILL_PENALTY,
  spawnIntervalMs: COIN_CATCHER_SPAWN_INTERVAL_MS,
  fallDurationMs: COIN_CATCHER_FALL_DURATION_MS,
} as const;
