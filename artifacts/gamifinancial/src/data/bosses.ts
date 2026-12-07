/**
 * Phase 5 — Boss roster.
 *
 * Each boss is a self-contained 2–3 minute mode showcase with its own
 * mechanic. World-gating thresholds and reward sizes live here; per-mechanic
 * tuning (timers, HP, round counts) lives in `src/config/phase5Tuning.ts`.
 *
 * The original Impulse Monster (Phase 1, dialogue-mode) is intentionally NOT
 * part of this roster — it lives on its own legacy code path so saves stay
 * compatible. The 4 entries below are the new themed bosses introduced here.
 */
import type { QuestWorld } from "./quests";
import { BOSS_QUEST_THRESHOLD, INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD } from "../config/phase5Tuning";

export type BossId = "debt-dragon" | "fomo-phantom" | "scam-shadow" | "inflation-hydra";

export type BossMechanic =
  | "payment-priority"
  | "swipe-resist"
  | "spot-the-flag"
  | "rising-prices";

export interface BossConfig {
  id: BossId;
  name: string;
  emoji: string;
  /** Anchor world for shelf placement on the Kingdom Map. */
  world: QuestWorld;
  mechanic: BossMechanic;
  /** Default narrator setup line shown in the encounter intro (Builder voice). */
  intro: string;
  /** Ages 10-13 friendly intro variant. */
  introExplorer: string;
  /** Ages 18-20 mature intro variant. */
  introAnalyst: string;
  /** XP awarded on first defeat. */
  rewardXp: number;
  /** Coins awarded on first defeat. */
  rewardCoins: number;
  /** Whether the Phase-3 Impulse Monster mascot pops in as a foil. */
  withImpulseCameo: boolean;
  /**
   * Quests-required gating. For Inflation Hydra this is interpreted as a
   * cross-world TOTAL completed-quests count; for the others it's the
   * count of quests completed inside that boss's anchor world.
   */
  questsRequired: number;
}

export const BOSSES: BossConfig[] = [
  {
    id: "debt-dragon",
    name: "Debt Dragon",
    emoji: "🐉",
    world: "Banking Bay",
    mechanic: "payment-priority",
    intro:
      "The Debt Dragon coils around four overdue bills. Pay the costliest one first or watch interest scorch your stash.",
    introExplorer:
      "A grumpy dragon is sitting on four bills. Pay the meanest one (highest interest) first!",
    introAnalyst:
      "Four debts. One clock. APR matters more than balance — order them most-expensive-first.",
    rewardXp: 60,
    rewardCoins: 40,
    withImpulseCameo: true,
    questsRequired: BOSS_QUEST_THRESHOLD,
  },
  {
    id: "fomo-phantom",
    name: "FOMO Phantom",
    emoji: "👻",
    world: "Investment Island",
    mechanic: "swipe-resist",
    intro:
      "The FOMO Phantom whispers six hot tips. Resist the urge to buy in. Patience wins.",
    introExplorer:
      "A spooky ghost shouts 'BUY NOW!' six times. Just say no thanks.",
    introAnalyst:
      "Six pitches, each a recency-biased trap. Pass on all of them and the Phantom fades.",
    rewardXp: 60,
    rewardCoins: 40,
    withImpulseCameo: true,
    questsRequired: BOSS_QUEST_THRESHOLD,
  },
  {
    id: "scam-shadow",
    name: "Scam Shadow",
    emoji: "🕶️",
    world: "Investor's Tower",
    mechanic: "spot-the-flag",
    intro:
      "Five offers slide across the table. One is a scam each round. Spot the red flag.",
    introExplorer:
      "Some deals look great but smell fishy. Tap the one that doesn't add up.",
    introAnalyst:
      "Pattern recognition. Pick the offer that fails the smell test in each round.",
    rewardXp: 75,
    rewardCoins: 50,
    withImpulseCameo: false,
    questsRequired: BOSS_QUEST_THRESHOLD,
  },
  {
    id: "inflation-hydra",
    name: "Inflation Hydra",
    emoji: "🐲",
    world: "Business Factory",
    mechanic: "rising-prices",
    intro:
      "Prices climb each round. Reallocate your budget across food, rent, and savings to keep the household standing.",
    introExplorer:
      "Things keep getting pricier! Spend on food and rent first, save what's left.",
    introAnalyst:
      "Four rounds. Prices climb each round. Cover essentials, protect a savings floor, watch the cushion shrink.",
    rewardXp: 75,
    rewardCoins: 50,
    withImpulseCameo: false,
    questsRequired: INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD,
  },
];

const bossMap = new Map(BOSSES.map((b) => [b.id, b]));

export function getBoss(id: BossId): BossConfig {
  const b = bossMap.get(id);
  if (!b) throw new Error(`Unknown boss id: ${id}`);
  return b;
}
