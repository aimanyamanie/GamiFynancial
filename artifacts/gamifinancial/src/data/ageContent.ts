/**
 * Age Content Resolver
 * ============================================================================
 *
 * Reads age-aware concepts (./ageAwareConcepts.ts) and returns content
 * pre-resolved to the existing Quest / KingdomEvent shapes — so the rest of
 * the app does not need to know that an age-variant layer exists.
 *
 * Age-band fallback rule (per spec):
 *   - The age-aware concept pool is the sole runtime source of events and
 *     quests. If a concept is missing a variant for the player's age band,
 *     fall back to "14-17" (Builder Mode) and emit a console warning so the
 *     app never breaks because of missing content.
 *
 * Reward scaling per spec:
 *   - Explorer (10-13):  XP 10-20, Coins 5-15
 *   - Builder (14-17):   XP 20-35, Coins 10-25
 *   - Analyst (18-20):   XP 30-50, Coins 15-35
 * Variants in ageAwareConcepts.ts are authored within these ranges, so the
 * resolver simply passes them through.
 * ============================================================================
 */

import type { AgeBand } from "./avatars";
import type { Quest, QuestWorld } from "./quests";
import type { KingdomEvent, TurnType } from "./kingdomEvents";
import {
  type QuestConcept,
  type EventConcept,
  type QuestAgeVariant,
  type EventAgeVariant,
  type Difficulty,
  type BloomLevel,
  QUEST_CONCEPTS as ORIGINAL_QUEST_CONCEPTS,
  EVENT_CONCEPTS as ORIGINAL_EVENT_CONCEPTS,
} from "./ageAwareConcepts";
import {
  LEGACY_QUEST_CONCEPTS,
  LEGACY_EVENT_CONCEPTS,
} from "./ageAwareConceptsLegacy";

// Single authoritative pool used at runtime for every event and quest.
// Every concept has 3 age-band variants (10-13 / 14-17 / 18-20) and is
// resolved to a band-specific Quest / KingdomEvent by the helpers below.
// Authored across two files purely for readability:
//   Events: 34 concepts (102 variants)
//   Quests: 63 concepts (189 variants)
//   Per-world quest counts: BV 13, BB 8, II 15, BF 12, FMA 15
export const QUEST_CONCEPTS: QuestConcept[] = [
  ...ORIGINAL_QUEST_CONCEPTS,
  ...LEGACY_QUEST_CONCEPTS,
];
export const EVENT_CONCEPTS: EventConcept[] = [
  ...ORIGINAL_EVENT_CONCEPTS,
  ...LEGACY_EVENT_CONCEPTS,
];
export type { QuestConcept, EventConcept, Difficulty, BloomLevel };

const FALLBACK_BAND: AgeBand = "14-17";

// ─── Resolver helpers ──────────────────────────────────────────────────────

function pickQuestVariant(
  concept: QuestConcept,
  ageBand: AgeBand
): QuestAgeVariant {
  const variant = concept.ageVariants[ageBand];
  if (variant) return variant;
  console.warn(
    `[ageContent] Quest concept "${concept.id}" has no variant for ageBand "${ageBand}", falling back to "${FALLBACK_BAND}".`
  );
  const fallback = concept.ageVariants[FALLBACK_BAND];
  if (!fallback) {
    // Last-resort: any variant we have, just so we don't crash.
    const any = Object.values(concept.ageVariants).find(Boolean);
    if (!any) {
      throw new Error(
        `[ageContent] Quest concept "${concept.id}" has zero age variants.`
      );
    }
    return any;
  }
  return fallback;
}

function pickEventVariant(
  concept: EventConcept,
  ageBand: AgeBand
): EventAgeVariant {
  const variant = concept.ageVariants[ageBand];
  if (variant) return variant;
  console.warn(
    `[ageContent] Event concept "${concept.id}" has no variant for ageBand "${ageBand}", falling back to "${FALLBACK_BAND}".`
  );
  const fallback = concept.ageVariants[FALLBACK_BAND];
  if (!fallback) {
    const any = Object.values(concept.ageVariants).find(Boolean);
    if (!any) {
      throw new Error(
        `[ageContent] Event concept "${concept.id}" has zero age variants.`
      );
    }
    return any;
  }
  return fallback;
}

// ─── Public API: Quest resolution ──────────────────────────────────────────

/** Resolve a single quest concept to a Quest object for the given age band. */
export function resolveQuestForAge(
  concept: QuestConcept,
  ageBand: AgeBand
): Quest {
  const v = pickQuestVariant(concept, ageBand);
  return {
    // Concept id is used so completedQuestIds stays stable across age switches.
    id: concept.id,
    world: concept.world,
    ageBands: [ageBand], // resolved Quest is age-specific by definition
    title: v.title,
    scenario: v.scenario,
    options: v.options,
    explanation: v.explanation,
    // For Explorer, the FeedbackScreen also reads simpleExplanation; the
    // variant explanation itself is already age-tuned, so reuse it.
    simpleExplanation: ageBand === "10-13" ? v.explanation : undefined,
    xpReward: v.xpReward,
    coinReward: v.coinReward,
    buildingUnlocked: concept.buildingUnlocked,
  };
}

/** All age-aware quests resolved for a band (optionally filtered by world). */
export function getAgeAwareQuestPool(
  ageBand: AgeBand,
  world?: QuestWorld
): Quest[] {
  return QUEST_CONCEPTS
    .filter((c) => (world ? c.world === world : true))
    .map((c) => resolveQuestForAge(c, ageBand));
}

/** True if a given concept id (e.g. "qc-windfall") is an age-aware quest. */
export function isAgeAwareQuestId(id: string): boolean {
  return QUEST_CONCEPTS.some((c) => c.id === id);
}

// ─── Public API: Event resolution ──────────────────────────────────────────

/** Resolve a single event concept to a KingdomEvent for the given age band. */
export function resolveEventForAge(
  concept: EventConcept,
  ageBand: AgeBand
): KingdomEvent {
  const v = pickEventVariant(concept, ageBand);
  return {
    id: concept.id,
    category: concept.category,
    turnType: concept.turnType,
    icon: concept.icon,
    vibe: concept.vibe,
    concept: concept.baseConcept,
    title: v.title,
    story: v.story,
    choices: v.choices,
    educational: v.educational,
    realLife: v.realLife,
    xpReward: v.xpReward,
    coinReward: v.coinReward,
  };
}

/**
 * Pick the next age-aware event for the given turn.
 *
 * Picker priority (most-preferred first):
 *   1. Unseen-of-type AND not in recent window → guarantees novelty
 *      until a turn-type pool is exhausted.
 *   2. Unseen-of-type (recent window ignored) → still a brand-new story
 *      even if it overlaps the recent window.
 *   3. Of-type but not in recent window → safest repeat.
 *   4. Any matching concept → last-resort repeat (keeps the game playable
 *      after Replay Stories is enabled).
 */
export function pickAgeAwareEvent(
  turnNumber: number,
  recentEventIds: string[],
  seenEventIds: string[],
  ageBand: AgeBand
): KingdomEvent | null {
  // 5-turn cycle: personal → business → world → investment → macro.
  const cycleIdx = ((turnNumber - 1) % 5) + 1;
  const targetType: TurnType =
    cycleIdx === 1 ? "personal"
      : cycleIdx === 2 ? "business"
      : cycleIdx === 3 ? "world"
      : cycleIdx === 4 ? "investment"
      : "macro";

  const matching = EVENT_CONCEPTS.filter((c) => c.turnType === targetType);
  if (matching.length === 0) return null;

  const seen = new Set(seenEventIds);
  const recent = new Set(recentEventIds);

  const unseenAndFresh = matching.filter((c) => !seen.has(c.id) && !recent.has(c.id));
  const unseen = matching.filter((c) => !seen.has(c.id));
  const fresh = matching.filter((c) => !recent.has(c.id));

  const pool =
    unseenAndFresh.length > 0 ? unseenAndFresh
      : unseen.length > 0 ? unseen
      : fresh.length > 0 ? fresh
      : matching;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return resolveEventForAge(pick, ageBand);
}

// ─── Story progress / completion helpers ────────────────────────────────────

/** Total number of unique main-story event concepts in the merged pool. */
export const TOTAL_STORY_EVENTS = EVENT_CONCEPTS.length;

/** All event concept IDs — used to clamp persisted progress to the live pool. */
export function getAllEventIds(): string[] {
  return EVENT_CONCEPTS.map((c) => c.id);
}

/**
 * Compute story-progress numbers for the dashboard pill and completion check.
 * `seen` is clamped to the current pool (defensive: stale IDs ignored).
 */
export function getStoryProgress(seenEventIds: string[]): {
  seen: number;
  total: number;
  isComplete: boolean;
} {
  const known = new Set(EVENT_CONCEPTS.map((c) => c.id));
  const seen = seenEventIds.filter((id) => known.has(id)).length;
  return { seen, total: TOTAL_STORY_EVENTS, isComplete: seen >= TOTAL_STORY_EVENTS };
}

/**
 * Per-theme breakdown of unique events seen, grouped by `turnType`.
 * Returned in the canonical 5-turn cycle order so the UI can render
 * the themes in a consistent sequence regardless of pool order.
 */
export interface ThemeProgress {
  turnType: TurnType;
  seen: number;
  total: number;
}

const THEME_ORDER: TurnType[] = [
  "personal",
  "business",
  "world",
  "investment",
  "macro",
];

export function getStoryProgressByTheme(seenEventIds: string[]): ThemeProgress[] {
  const seen = new Set(seenEventIds);
  return THEME_ORDER.map((turnType) => {
    const pool = EVENT_CONCEPTS.filter((c) => c.turnType === turnType);
    const seenCount = pool.reduce((n, c) => n + (seen.has(c.id) ? 1 : 0), 0);
    return { turnType, seen: seenCount, total: pool.length };
  });
}

// ─── Public API: lookup by concept id (used to render an in-progress quest) ─

export function findQuestConceptById(id: string): QuestConcept | undefined {
  return QUEST_CONCEPTS.find((c) => c.id === id);
}

export function findEventConceptById(id: string): EventConcept | undefined {
  return EVENT_CONCEPTS.find((c) => c.id === id);
}

// ─── Difficulty / Bloom passthrough (used by UI for optional pills) ────────

export interface ResolvedQuestMeta {
  difficulty: Difficulty;
  bloomLevel: BloomLevel;
}

/** Returns meta (difficulty, bloom level) for an age-aware quest, or null. */
export function getAgeAwareQuestMeta(
  conceptId: string,
  ageBand: AgeBand
): ResolvedQuestMeta | null {
  const c = findQuestConceptById(conceptId);
  if (!c) return null;
  const v = pickQuestVariant(c, ageBand);
  return { difficulty: v.difficulty, bloomLevel: v.bloomLevel };
}
