/**
 * v3 Task B — Central perk-resolution surface.
 *
 * Buildings ship from Task A as DATA only — every behavioural effect lands
 * here. The rest of the engine never inspects `ownedBuildings` directly; it
 * goes through one of these helpers so the rules (tier supersession,
 * presence vs. additive vs. max stacking) live in one place.
 *
 * Stacking semantics (per perk kind):
 *
 *   Supersedes within building (top tier wins, do NOT sum tiers):
 *     - coinPerTurn
 *     - coinPerTurnWhileStatAbove / Below
 *     - coinPerTurnPerAdvisorOfPrinciple
 *
 *   Additive (every owned tier contributes, summed across all buildings):
 *     - extraAdvisorSlot
 *     - extraCoinsPerCatcherCoin
 *     - fasterCoinCatcher.turnsOff
 *     - questXpBuff.percent
 *
 *   Max wins (highest threshold/floor across all owned tiers):
 *     - moodFloor
 *     - impulseTauntSuppression
 *
 *   Presence (boolean OR across all owned tiers):
 *     - unlockCardPool
 *     - unlockBoss
 *     - unlockVocabGlossary
 *     - showDelayedConsequenceTiming
 *     - cosmeticSlotUnlock (per slot)
 *     - kingdomSageTitleDisplay
 */
import {
  KINGDOM_BUILDINGS,
  type BuildingDef,
  type BuildingId,
  type BuildingTier,
  type BuildingTierDef,
  type BuildingPerk,
} from "../data/kingdomBuildings";
import type { StatKey, KingdomStats } from "../data/kingdomStats";
import type { BossId } from "../data/bosses";
import { getPrestigeBonuses } from "../data/prestigePerks";

/** Default equipped-advisor cap; building perks raise this. Hard cap at 4. */
export const BASE_ADVISOR_SLOTS = 2;
export const MAX_ADVISOR_SLOTS = 4;

/**
 * Principle tag per advisor. AdvisorCard.principle is per-band PROSE; this
 * map is the gameplay-facing classification used by Bank's
 * `coinPerTurnPerAdvisorOfPrinciple` perk. Every advisor must appear here —
 * the unit of failure is a TS compile error in the helper, not a silent skip.
 */
export type AdvisorPrincipleTag =
  | "Save"
  | "Spend"
  | "Borrow"
  | "Invest"
  | "Earn"
  | "Protect";

export const ADVISOR_PRINCIPLE: Record<string, AdvisorPrincipleTag> = {
  "compound-carl": "Save",
  "budget-beatrice": "Spend",
  "index-indra": "Invest",
  "emergency-eli": "Protect",
  "debt-dora": "Borrow",
  "rate-rohan": "Save",
  "patience-priya": "Spend",
  "hustle-hana": "Earn",
  "tax-tomo": "Earn",
  "scam-spotter-sage": "Protect",
  "goal-gita": "Save",
  "opportunity-omar": "Invest",
};

/** Minimal player shape consumed by these helpers — keeps the imports light. */
export interface PerkPlayer {
  ownedBuildings: Partial<Record<BuildingId, BuildingTier>>;
  equippedAdvisors: readonly string[];
  stats: KingdomStats;
  /**
   * Task #38 — list of prestige perk ids the player has earned across all
   * past "Begin a new reign" resets. Optional so legacy call-sites that
   * synthesize a PerkPlayer don't need to be updated.
   */
  prestigePerks?: readonly string[];
}

/** Iterate owned (building, tier) pairs. Internal building block. */
function* ownedTierPairs(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): Generator<{ building: BuildingDef; tier: BuildingTier; tierDef: BuildingTierDef }> {
  for (const building of KINGDOM_BUILDINGS) {
    const top = owned[building.id];
    if (!top) continue;
    for (let t = 1; t <= top; t += 1) {
      yield {
        building,
        tier: t as BuildingTier,
        tierDef: building.tiers[t - 1],
      };
    }
  }
}

/**
 * For each owned building, return the HIGHEST-tier perk matching `kind`, or
 * undefined if no owned tier has one. Used by superseding perk kinds where
 * T3's number wins over T2/T1 within the same building.
 */
function highestTierPerkPerBuilding<K extends BuildingPerk["kind"]>(
  owned: Partial<Record<BuildingId, BuildingTier>>,
  kind: K,
): Array<{
  building: BuildingDef;
  perk: Extract<BuildingPerk, { kind: K }>;
}> {
  const out: Array<{
    building: BuildingDef;
    perk: Extract<BuildingPerk, { kind: K }>;
  }> = [];
  for (const building of KINGDOM_BUILDINGS) {
    const top = owned[building.id];
    if (!top) continue;
    let found: Extract<BuildingPerk, { kind: K }> | undefined;
    // Walk top → bottom so the FIRST match is the highest owned tier with this kind.
    for (let t = top; t >= 1; t -= 1) {
      const p = building.tiers[t - 1].perks.find((q) => q.kind === kind) as
        | Extract<BuildingPerk, { kind: K }>
        | undefined;
      if (p) {
        found = p;
        break;
      }
    }
    if (found) out.push({ building, perk: found });
  }
  return out;
}

// ───────────────────────────────────────────────────────────────────────────
// Advisor slots
// ───────────────────────────────────────────────────────────────────────────

/**
 * Equipped-advisor cap. Base 2 + sum of every owned `extraAdvisorSlot.count`
 * across every owned tier of every building (additive). Clamped at
 * `MAX_ADVISOR_SLOTS`.
 */
export function getMaxAdvisorSlots(
  owned: Partial<Record<BuildingId, BuildingTier>>,
  prestigePerks: readonly string[] = [],
): number {
  let extra = 0;
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "extraAdvisorSlot") extra += p.count;
    }
  }
  // Task #38 — Regent's Seal prestige perk adds an advisor slot per stack.
  // Clamped at MAX_ADVISOR_SLOTS so 5+ seals don't blow past the hard cap.
  extra += getPrestigeBonuses(prestigePerks).advisorSlots;
  return Math.min(MAX_ADVISOR_SLOTS, BASE_ADVISOR_SLOTS + extra);
}

// ───────────────────────────────────────────────────────────────────────────
// Passive coin tick
// ───────────────────────────────────────────────────────────────────────────

export interface PassiveTickSource {
  buildingId: BuildingId;
  /** Human-readable label for dashboard breakdown. */
  label: string;
  amount: number;
}

export interface PassiveTickResult {
  amount: number;
  sources: PassiveTickSource[];
  /**
   * Task #42 — extra coins added on top of the unboosted baseline by the
   * Weekly Royal Briefing perk boost. Always 0 when no `weeklyBoost` arg
   * is passed. Used by GameContext to fire `weekly.briefing.perkBoostApplied`
   * telemetry only when the boost actually moved the needle.
   */
  weeklyBoostExtra: number;
  /** Set of building IDs whose sources were multiplied this tick (subset of `weeklyBoost.buildingIds`). */
  weeklyBoostBuildingIds: BuildingId[];
}

/**
 * Task #42 — optional weekly perk boost. When provided, every passive
 * source belonging to a building in `buildingIds` has its `amount`
 * multiplied by `factor` (then floored back to an integer so coin counts
 * stay whole). Sources from other buildings are unchanged. Pure helper —
 * no telemetry, no state mutation.
 */
export interface WeeklyPassiveBoost {
  buildingIds: readonly BuildingId[];
  factor: number;
}

/**
 * Sum of all per-turn coin drips owed THIS turn given the player's owned
 * buildings, current stats, and equipped advisors.
 *
 * - `coinPerTurn`: highest tier of that kind per building (supersedes).
 * - `coinPerTurnWhileStatAbove/Below`: highest tier per building; only fires
 *   if the stat condition holds.
 * - `coinPerTurnPerAdvisorOfPrinciple`: highest tier per building; multiplied
 *   by count of equipped advisors with that principle tag.
 *
 * Caller is responsible for adding `amount` to coins (via `awardCoins(...,
 * "passive")`) and the breakdown UI consumes `sources`.
 */
export function tickPassiveIncome(
  player: PerkPlayer,
  weeklyBoost?: WeeklyPassiveBoost | null,
): PassiveTickResult {
  const sources: PassiveTickSource[] = [];

  // Flat drip per building.
  for (const { building, perk } of highestTierPerkPerBuilding(player.ownedBuildings, "coinPerTurn")) {
    if (perk.amount > 0) {
      sources.push({ buildingId: building.id, label: building.name, amount: perk.amount });
    }
  }

  // Conditional drip — stat above threshold.
  for (const { building, perk } of highestTierPerkPerBuilding(
    player.ownedBuildings,
    "coinPerTurnWhileStatAbove",
  )) {
    if (player.stats[perk.stat] > perk.threshold && perk.amount > 0) {
      sources.push({
        buildingId: building.id,
        label: `${building.name} (${perk.stat} > ${perk.threshold})`,
        amount: perk.amount,
      });
    }
  }

  // Conditional drip — stat below threshold.
  for (const { building, perk } of highestTierPerkPerBuilding(
    player.ownedBuildings,
    "coinPerTurnWhileStatBelow",
  )) {
    if (player.stats[perk.stat] < perk.threshold && perk.amount > 0) {
      sources.push({
        buildingId: building.id,
        label: `${building.name} (${perk.stat} < ${perk.threshold})`,
        amount: perk.amount,
      });
    }
  }

  // Per equipped advisor of principle (Bank).
  for (const { building, perk } of highestTierPerkPerBuilding(
    player.ownedBuildings,
    "coinPerTurnPerAdvisorOfPrinciple",
  )) {
    const count = player.equippedAdvisors.filter(
      (id) => ADVISOR_PRINCIPLE[id] === perk.principle,
    ).length;
    if (count > 0 && perk.amount > 0) {
      sources.push({
        buildingId: building.id,
        label: `${building.name} (×${count} ${perk.principle} Council Card${count === 1 ? "" : "s"})`,
        amount: perk.amount * count,
      });
    }
  }

  // Task #38 — Royal Crown prestige perk drips a flat +1 coin per stack
  // every turn, independent of any building. Surfaces as a distinct
  // breakdown entry so the dashboard can label it "Royal Crown ×N".
  // Pushed BEFORE the weekly boost loop so crown coins can also be
  // amplified by a matching weekly theme (its source uses marketStall
  // as its buildingId — if a future theme excludes prestige perks,
  // gate boostedSet/targetIds by source.label here).
  const crownCoins = getPrestigeBonuses(player.prestigePerks ?? []).passiveCoins;
  if (crownCoins > 0) {
    sources.push({
      buildingId: "marketStall",
      label: `Royal Crown${crownCoins > 1 ? ` ×${crownCoins}` : ""}`,
      amount: crownCoins,
    });
  }

  // Task #42 — apply weekly perk boost (if any) by multiplying matching
  // sources in place. Tracked separately so callers can attribute the
  // extra coins back to the active Royal Briefing.
  let weeklyBoostExtra = 0;
  const boostedSet = new Set<BuildingId>();
  if (weeklyBoost && weeklyBoost.factor > 1 && weeklyBoost.buildingIds.length > 0) {
    const targetIds = new Set<BuildingId>(weeklyBoost.buildingIds);
    for (const src of sources) {
      if (!targetIds.has(src.buildingId)) continue;
      const before = src.amount;
      const after = Math.floor(before * weeklyBoost.factor);
      if (after > before) {
        src.amount = after;
        src.label = `${src.label} ⚡`;
        weeklyBoostExtra += after - before;
        boostedSet.add(src.buildingId);
      }
    }
  }

  const amount = sources.reduce((s, src) => s + src.amount, 0);
  return {
    amount,
    sources,
    weeklyBoostExtra,
    weeklyBoostBuildingIds: Array.from(boostedSet),
  };
}

// ───────────────────────────────────────────────────────────────────────────
// Boss / world / card-pool gates
// ───────────────────────────────────────────────────────────────────────────

/**
 * True iff some owned tier unlocks the given boss. Pair this with the
 * existing quest-threshold check using OR semantics in `getBossUnlocked` —
 * a player who already met the quest threshold should never lose access if
 * they later raze a building, and a player who built the unlocking tier
 * should bypass the quest threshold.
 */
export function getBossUnlockedByBuilding(
  owned: Partial<Record<BuildingId, BuildingTier>>,
  bossId: BossId,
): boolean {
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "unlockBoss" && p.bossId === bossId) return true;
    }
  }
  return false;
}

/** Set of card-pool IDs unlocked by any owned tier. */
export function getCardPoolUnlocks(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): Set<string> {
  const pools = new Set<string>();
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "unlockCardPool") pools.add(p.poolId);
    }
  }
  return pools;
}

// ───────────────────────────────────────────────────────────────────────────
// Coin Catcher tuning
// ───────────────────────────────────────────────────────────────────────────

/** Sum of all `fasterCoinCatcher.turnsOff` across owned tiers. */
export function getCoinCatcherTurnsOff(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): number {
  let total = 0;
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "fasterCoinCatcher") total += p.turnsOff;
    }
  }
  return total;
}

/** Sum of all `extraCoinsPerCatcherCoin.amount` across owned tiers. */
export function getCoinCatcherCoinBonus(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): number {
  let total = 0;
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "extraCoinsPerCatcherCoin") total += p.amount;
    }
  }
  return total;
}

// ───────────────────────────────────────────────────────────────────────────
// Quest XP / mood floor / impulse suppression / visibility flags
// ───────────────────────────────────────────────────────────────────────────

/**
 * Returns the multiplier fraction to apply to quest XP. E.g. School T2's
 * `questXpBuff.percent = 25` returns 0.25 so callers do
 * `Math.round(xp * (1 + getQuestXpBuff(...)))`. Additive across tiers.
 */
export function getQuestXpBuff(
  owned: Partial<Record<BuildingId, BuildingTier>>,
  prestigePerks: readonly string[] = [],
): number {
  let pct = 0;
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "questXpBuff") pct += p.percent;
    }
  }
  // Task #38 — Scholar's Circlet adds +10% per stack on top of building buffs.
  return pct / 100 + getPrestigeBonuses(prestigePerks).questXpBuffFrac;
}

/**
 * Stat floors. Plugs into `applyDelta(stats, delta, floors)`. Returns the
 * MAX floor across all owned tiers per stat — Temple T1 gives mood ≥ 10;
 * if a future tier adds mood ≥ 25, that one wins.
 */
export function getStatFloors(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): Partial<Record<StatKey, number>> {
  const floors: Partial<Record<StatKey, number>> = {};
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "moodFloor") {
        const prev = floors.mood ?? 0;
        if (p.floor > prev) floors.mood = p.floor;
      }
    }
  }
  return floors;
}

/**
 * Percent (0–100) by which to suppress impulse taunts. MAX across owned
 * tiers — owning two suppression tiers doesn't compound, it picks the
 * stronger one. Callers do `if (Math.random() * 100 < suppressionPercent) skip()`.
 */
export function getImpulseSuppressionPercent(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): number {
  let max = 0;
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "impulseTauntSuppression" && p.suppressionPercent > max) {
        max = p.suppressionPercent;
      }
    }
  }
  return max;
}

/** Castle Wing tiers gate cosmetic slots. T3's `kingdomSageTitleDisplay` is checked separately. */
export function isCosmeticSlotUnlocked(
  owned: Partial<Record<BuildingId, BuildingTier>>,
  slot: "flag" | "banner" | "badge" | "buildingSkin",
): boolean {
  // Badge + buildingSkin default to unlocked (they predate the Kingdom
  // Upgrade Layer) — only flag/banner are gated.
  if (slot === "badge" || slot === "buildingSkin") return true;
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "cosmeticSlotUnlock" && p.slot === slot) return true;
    }
  }
  return false;
}

export function hasKingdomSageTitleSlot(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): boolean {
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "kingdomSageTitleDisplay") return true;
    }
  }
  return false;
}

export function showsDelayedConsequenceTiming(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): boolean {
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "showDelayedConsequenceTiming") return true;
    }
  }
  return false;
}

export function hasVocabGlossary(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): boolean {
  for (const { tierDef } of ownedTierPairs(owned)) {
    for (const p of tierDef.perks) {
      if (p.kind === "unlockVocabGlossary") return true;
    }
  }
  return false;
}
