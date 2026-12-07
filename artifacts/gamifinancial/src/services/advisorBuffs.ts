/**
 * Phase 4 — Apply equipped advisor buffs to swipe outcomes.
 *
 * Buffs are intentionally tiny (capped at MAX_ADVISOR_BUFF_FRACTION = 3%)
 * and additive across equipped advisors. To prevent any combination from
 * dominating, the *total* applied fraction per kind is also clamped to the
 * same cap — owning two complementary advisors does not double the effect.
 *
 * Buff kinds:
 *   - xpFraction        → multiplies the swipe's xpReward
 *   - coinFraction      → multiplies the swipe's coinReward
 *   - statFraction(k)   → adds (delta_k * fraction) to a single stat delta
 *
 * No advisor can change the *sign* of a delta (capped at 3% of magnitude).
 */
import {
  ADVISOR_CARDS,
  type AdvisorCard,
} from "../data/advisors";
import type { StatDelta } from "../types/interactions";
import type { StatKey } from "../data/kingdomStats";
import { MAX_ADVISOR_BUFF_FRACTION } from "../config/designRules";

const advisorMap = new Map(ADVISOR_CARDS.map((a) => [a.id, a]));

function equippedCards(equippedIds: readonly string[]): AdvisorCard[] {
  const out: AdvisorCard[] = [];
  for (const id of equippedIds) {
    const c = advisorMap.get(id);
    if (c) out.push(c);
  }
  return out;
}

function clampFraction(f: number): number {
  return Math.max(-MAX_ADVISOR_BUFF_FRACTION, Math.min(MAX_ADVISOR_BUFF_FRACTION, f));
}

export interface BuffApplied {
  /** Modified stat delta after applying advisor stat-fraction buffs. */
  delta: StatDelta;
  /** Modified xp reward after applying xp-fraction buffs (rounded). */
  xp: number;
  /** Modified coin reward after applying coin-fraction buffs (rounded). */
  coin: number;
  /** Names of the advisors that contributed any nonzero adjustment. */
  contributors: string[];
}

export function applyEquippedBuffs(
  baseDelta: StatDelta,
  baseXp: number,
  baseCoin: number,
  equippedIds: readonly string[],
): BuffApplied {
  const cards = equippedCards(equippedIds);
  if (cards.length === 0) {
    return { delta: { ...baseDelta }, xp: baseXp, coin: baseCoin, contributors: [] };
  }

  let xpFrac = 0;
  let coinFrac = 0;
  const statFracs: Partial<Record<StatKey, number>> = {};
  const contributors: string[] = [];

  for (const card of cards) {
    const b = card.buff;
    if (b.kind === "xpFraction") {
      xpFrac += b.fraction;
      contributors.push(card.name);
    } else if (b.kind === "coinFraction") {
      coinFrac += b.fraction;
      contributors.push(card.name);
    } else if (b.kind === "statFraction" && b.stat) {
      statFracs[b.stat] = (statFracs[b.stat] ?? 0) + b.fraction;
      contributors.push(card.name);
    }
  }

  // Re-clamp totals so 2 equipped advisors can't exceed the 3% ceiling.
  xpFrac = clampFraction(xpFrac);
  coinFrac = clampFraction(coinFrac);
  for (const k of Object.keys(statFracs) as StatKey[]) {
    statFracs[k] = clampFraction(statFracs[k] ?? 0);
  }

  const delta: StatDelta = { ...baseDelta };
  for (const k of Object.keys(statFracs) as StatKey[]) {
    const frac = statFracs[k] ?? 0;
    const base = delta[k] ?? 0;
    if (base === 0) continue; // never invent a delta on a stat that didn't move
    const adj = base * frac;
    // Round to nearest integer; use Math.sign to keep the small-magnitude
    // guarantee from creating spurious 0-rounded effects.
    const rounded = Math.trunc(adj + Math.sign(adj) * 0.5);
    if (rounded !== 0) delta[k] = base + rounded;
  }

  const xp = Math.max(0, Math.round(baseXp * (1 + xpFrac)));
  const coin = Math.max(0, Math.round(baseCoin * (1 + coinFrac)));

  return { delta, xp, coin, contributors };
}
