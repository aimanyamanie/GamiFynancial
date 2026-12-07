import type { KingdomStats, StatKey } from "./kingdomStats";

// ─── Event types ──────────────────────────────────────────────────────────────

export type EventCategory =
  | "inflation"
  | "energy"
  | "geopolitical"
  | "recession"
  | "market"
  | "business"
  | "personal"
  | "tech";

/**
 * A "turn type" tells the engine which slot of the 5-turn cycle this event
 * belongs in. The cycle is:
 *   1. personal money decision
 *   2. business / income decision
 *   3. random world event
 *   4. investment / fund decision
 *   5. macro / shock event
 */
export type TurnType =
  | "personal"
  | "business"
  | "world"
  | "investment"
  | "macro";

export interface EventChoice {
  label: string;
  emoji?: string;
  /** Stat changes to apply if chosen. */
  delta: Partial<KingdomStats>;
  /** Short sentence shown on the consequence screen. */
  consequence: string;
  /** Optional tag for the choice's strategic personality. */
  style?: "safe" | "aggressive" | "balanced" | "risky" | "smart";
}

export interface KingdomEvent {
  id: string;
  category: EventCategory;
  turnType: TurnType;
  title: string;
  /** Short story text shown on the event card. */
  story: string;
  /** Single-character / emoji icon for the event card. */
  icon: string;
  /** "storm" | "sun" | "warning" | "neutral" — drives the card vibe. */
  vibe: "storm" | "sun" | "warning" | "neutral";
  /** Educational concept this event teaches. */
  concept: string;
  choices: EventChoice[];
  /** Educational explanation shown on consequence screen. */
  educational: string;
  /** One-line "Why This Matters in Real Life" insight. */
  realLife: string;
  xpReward: number;
  coinReward: number;
}

// ─── KINGDOM_EVENTS (deprecated) ──────────────────────────────────────────────
// All legacy events have been migrated to the age-aware concept format —
// see ./ageAwareConceptsLegacy.ts (LEGACY_EVENT_CONCEPTS) and the merged
// EVENT_CONCEPTS in ./ageContent.ts. This array is intentionally empty;
// types and helpers below are preserved for any remaining call sites.

export const KINGDOM_EVENTS: KingdomEvent[] = [
  /* migrated to ageAwareConceptsLegacy.ts */
];

// ─── Engine helpers ────────────────────────────────────────────────────────────

/** Get the turn-type for a given turn number in the 5-turn cycle. */
export function turnTypeForTurn(turnNumber: number): TurnType {
  // turnNumber is 1-indexed — within each cycle of 5 turns:
  const idx = ((turnNumber - 1) % 5) + 1;
  switch (idx) {
    case 1: return "personal";
    case 2: return "business";
    case 3: return "world";
    case 4: return "investment";
    case 5: return "macro";
    default: return "personal";
  }
}

/**
 * Pick the next event for a given turn, avoiding recently-seen events when
 * possible. Falls back to any event of the right type if all have been seen.
 */
export function pickNextEvent(
  turnNumber: number,
  recentEventIds: string[]
): KingdomEvent {
  const targetType = turnTypeForTurn(turnNumber);
  const pool = KINGDOM_EVENTS.filter((e) => e.turnType === targetType);
  const fresh = pool.filter((e) => !recentEventIds.includes(e.id));
  const choices = fresh.length > 0 ? fresh : pool;
  return choices[Math.floor(Math.random() * choices.length)];
}

/** Compute the deltas-summary used by the consequence screen. */
export interface AppliedDelta {
  key: StatKey;
  before: number;
  after: number;
  change: number;
}

export function describeDelta(
  before: KingdomStats,
  after: KingdomStats
): AppliedDelta[] {
  const out: AppliedDelta[] = [];
  (Object.keys(before) as StatKey[]).forEach((k) => {
    if (after[k] !== before[k]) {
      out.push({ key: k, before: before[k], after: after[k], change: after[k] - before[k] });
    }
  });
  return out;
}
