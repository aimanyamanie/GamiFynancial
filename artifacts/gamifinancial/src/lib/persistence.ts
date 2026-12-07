import type { ActiveCondition, PlayerState } from "../context/GameContext";
import type { AgeBand, Avatar } from "../data/avatars";
import { AVATARS } from "../data/avatars";
import type { KingdomStats, StatKey } from "../data/kingdomStats";
import { INITIAL_STATS } from "../data/kingdomStats";
import type { ActivePrep, PrepStrategyId } from "../data/prepStrategies";
import { rollNextPrepGap } from "../data/prepStrategies";
import type { QuestWorld } from "../data/quests";
import { QUEST_CONCEPTS, EVENT_CONCEPTS } from "../data/ageContent";
import { SWIPE_EVENTS } from "../data/swipeEvents";
import {
  ECONOMIC_CONDITIONS,
  NEWS_SCROLL_INTERVAL_TURNS,
  type EconomicConditionId,
} from "../data/economicConditions";
import { COIN_CATCHER_FIRST_INVITE_TURN } from "../config/phase5Tuning";
import {
  KINGDOM_BUILDINGS,
  type BuildingId,
  type BuildingTier,
} from "../data/kingdomBuildings";
import { sanitizePrestigePerks } from "../data/prestigePerks";
import { sanitizeJournal } from "../../../../lib/kingdom-journal.mjs";

// Schema versioning:
//   V1 — initial persisted player state.
//   V2 — adds main-story completion tracking:
//          • seenEventIds: lifetime list of event concept IDs encountered
//          • kingdomSageEarned: one-time "Kingdom Sage" badge flag
//          • storyCompletionBonusPaid: gates the +250 coin completion bonus
//   V3 — Phase 0 foundations for the v2 refactor. Adds collection arrays for
//        upcoming reward systems (Advisor Packs, Cosmetic Chests, Bosses) and
//        an Impulse-Monster cumulative score that Phase 3 will visualize.
//        Prep fields are PRESERVED at v3 — Phase 4 will demote prep to an
//        infrequent swipe variant and a future migration can drop them then. v3 also
//        threads an oldId→newId remap through the migration so Phase 1 can
//        re-key event IDs without losing seen/recent history.
//   V4 — persists cadence state that previously lived only in memory:
//          • nextMiniGameDueAt (Phase 5)
//          • nextNewsDueAt + activeCondition (Phase 4)
//        This removes the deterministic-snap workaround in `buildInitialState`
//        so a refresh between cadence rolls preserves the in-session randomized
//        gap. Player block is otherwise unchanged from v3.
//   V8 — Task #34: adds `kingdomCompleteCelebrated: boolean` to player. One-shot
//        flag that gates the new "Your kingdom is at its peak" overlay so it
//        fires exactly once across sessions. Migrated saves backfill the flag
//        based on whether all 8 buildings are already at tier 3 (a save loaded
//        in that state was clearly past the moment we want to celebrate, so we
//        avoid retroactively replaying it).
//   V10 — Task #42: adds `lastWeeklyBriefingIsoWeek: string | null` to player.
//        Tracks the most recent ISO-week key (YYYY-Www) on which the player
//        saw the Weekly Royal Briefing reveal. Used to gate the first
//        dashboard visit per week — additive on top of the existing turn-
//        based news scroll cadence. Migrated saves backfill to `null` so
//        their next dashboard visit fires the current week's briefing.
//   V9 — Task #37: extends Task #34 so the kingdom-completion milestone leaves
//        a permanent trace. Adds `kingdomCompletedAt: { turn: number;
//        earnedAt: number } | null` to player. Mutated by `purchaseBuildingTier`
//        at the same moment `kingdomCompleteCelebrated` flips to true; rendered
//        as a persistent "★ Kingdom Sovereign" chip on the dashboard +
//        BuildKingdomScreen. v8→v9 migration backfills `{ turn: player.turn,
//        earnedAt: Date.now() }` when the celebrated flag is already true so
//        veteran sovereigns still get the badge (the exact turn is unknown,
//        so we use the current turn as a best-effort lower bound).
//   V5 — Kingdom Upgrade Layer (v3 patch). Adds three player fields:
//          • ownedBuildings: Partial<Record<BuildingId, BuildingTier>>
//              — purchased building tiers (1–3) per building. Drives the new
//                Build screen and the kingdom scene composition.
//          • coinsLifetimeEarned: number
//              — cumulative coin awards across all sources. Backfilled to
//                `player.coins` on migration (lower bound; pre-v5 history is
//                unknown).
//          • coinsLifetimeSpent: number
//              — cumulative spend on building tiers. Starts at 0 for migrated
//                saves. Mutated by the Build screen's purchase handler.
//        Cadence block is unchanged from v4.

// ─── Versioned save format ───────────────────────────────────────────────────

export const STORAGE_KEY = "gamifinancial:save";
export const CURRENT_SCHEMA_VERSION = 10;

export interface PersistedCadence {
  nextMiniGameDueAt: number;
  nextNewsDueAt: number;
  activeCondition: ActiveCondition | null;
}

interface PersistedSaveV10 {
  version: 10;
  player: PlayerState;
  cadence: PersistedCadence;
}

type AnyPersistedSave = PersistedSaveV10;

// Set of valid building IDs for runtime validation. Kept in sync with the
// `KINGDOM_BUILDINGS` array — adding a new building automatically extends this
// set, so saves referencing the new ID will round-trip cleanly.
const KNOWN_BUILDING_IDS = new Set<string>(KINGDOM_BUILDINGS.map((b) => b.id));

function validateOwnedBuildings(v: unknown): Partial<Record<BuildingId, BuildingTier>> {
  if (!isObject(v)) return {};
  const out: Partial<Record<BuildingId, BuildingTier>> = {};
  for (const [key, raw] of Object.entries(v)) {
    if (!KNOWN_BUILDING_IDS.has(key)) continue;
    if (!isFiniteNumber(raw)) continue;
    const tier = Math.floor(raw);
    if (tier !== 1 && tier !== 2 && tier !== 3) continue;
    out[key as BuildingId] = tier as BuildingTier;
  }
  return out;
}

const STAT_KEYS: StatKey[] = [
  "health",
  "cash",
  "savings",
  "debt",
  "investment",
  "business",
  "risk",
  "mood",
  "opportunity",
];

const AGE_BANDS: AgeBand[] = ["10-13", "14-17", "18-20"];
const PREP_STRATEGY_IDS: PrepStrategyId[] = ["cash", "debt", "diversify", "spend"];
const QUEST_WORLDS: QuestWorld[] = [
  "Budget Village",
  "Banking Bay",
  "Investment Island",
  "Business Factory",
  "Investor's Tower",
];
const ECONOMIC_CONDITION_IDS = new Set<string>(ECONOMIC_CONDITIONS.map((c) => c.id));

/**
 * Phase 1 will rename some legacy event IDs as the 17 exam-style events are
 * converted to swipe cards. Add entries here to remap a player's saved progress
 * (seenEventIds / recentEventIds) without losing their story-completion count.
 *
 * Empty for Phase 0 — populated by Phase 1.
 */
export const EVENT_ID_REMAP: Readonly<Record<string, string>> = {
  // Phase 1 — 17 legacy ec-* event-concept ids remapped to swipe-card ids so
  // existing v3 saves preserve their seen/recent history when the main loop
  // pivots to the swipe deck. Mappings are best-effort by theme.
  "ec-inflation-spike": "arc-inflation-c1",
  "ec-market-drop": "swipe-macro-shop-closing",
  "ec-surprise-expense": "swipe-school-allowance-cut",
  "ec-ai-boom": "swipe-hustle-rate-raise",
  "ec-rate-hike": "swipe-macro-inflation-news",
  "ec-income-shock": "swipe-job-tip-share",
  "ec-tax-day": "swipe-job-paycheck-day",
  "ec-subscription-trap": "swipe-school-streaming-sub",
  "ec-depreciation-drive": "swipe-hustle-equipment",
  "ec-supplier-squeeze": "swipe-biz-refund-request",
  "ec-layoff-wave": "arc-first-job-c1",
  "ec-scam-alert": "swipe-family-cousin-loan",
  "ec-rent-hike": "swipe-college-meal-prep",
  "ec-crypto-fomo": "arc-hustle-c1",
  "ec-real-estate-cycle": "arc-phone-c1",
  "ec-trade-war": "swipe-macro-inflation-news",
  "ec-stimulus-wave": "swipe-job-paycheck-day",
};

function remapEventId(id: string): string {
  return EVENT_ID_REMAP[id] ?? id;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

// ─── Runtime validators ──────────────────────────────────────────────────────

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((s) => typeof s === "string");
}

function isStringRecord(v: unknown): v is Record<string, string> {
  if (!isObject(v)) return false;
  return Object.values(v).every((s) => typeof s === "string");
}

function validateStats(v: unknown): KingdomStats | null {
  if (!isObject(v)) return null;
  const out: Partial<KingdomStats> = {};
  for (const key of STAT_KEYS) {
    const n = v[key];
    if (!isFiniteNumber(n)) return null;
    out[key] = Math.max(0, Math.min(100, Math.round(n)));
  }
  return out as KingdomStats;
}

function validateAvatar(v: unknown): Avatar | null {
  if (v === null) return null;
  if (!isObject(v)) return null;
  const { id, name, emoji, description, color } = v;
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof emoji !== "string" ||
    typeof description !== "string" ||
    typeof color !== "string"
  ) {
    return null;
  }
  // Revision 15: names and pictures can change (Money Wizard became Patient
  // Investor), so a saved character is refreshed from the current list by id.
  const current = AVATARS.find((x) => x.id === id);
  if (current) return { ...current };
  return { id, name, emoji, description, color };
}

function validateAgeBand(v: unknown): AgeBand | null {
  if (v === null) return null;
  if (typeof v !== "string") return null;
  return (AGE_BANDS as string[]).includes(v) ? (v as AgeBand) : null;
}

function validateActivePrep(v: unknown): ActivePrep | null {
  if (v === null) return null;
  if (!isObject(v)) return null;
  const { strategy, turnsRemaining } = v;
  if (typeof strategy !== "string") return null;
  if (!(PREP_STRATEGY_IDS as string[]).includes(strategy)) return null;
  if (!isFiniteNumber(turnsRemaining)) return null;
  return {
    strategy: strategy as PrepStrategyId,
    turnsRemaining: Math.max(0, Math.floor(turnsRemaining)),
  };
}

function validateBuildings(v: unknown): PlayerState["unlockedBuildings"] | null {
  if (!Array.isArray(v)) return null;
  const out: PlayerState["unlockedBuildings"] = [];
  for (const item of v) {
    if (!isObject(item)) return null;
    const { name, world, unlockedAt } = item;
    if (typeof name !== "string" || typeof world !== "string" || !isFiniteNumber(unlockedAt)) {
      return null;
    }
    // Revision 16: the "Fund Manager Arena" world was renamed "Investor's Tower".
    const w = world === "Fund Manager Arena" ? "Investor's Tower" : world;
    if (!(QUEST_WORLDS as string[]).includes(w)) return null;
    out.push({ name, world: w as QuestWorld, unlockedAt });
  }
  return out;
}

function validateActiveCondition(v: unknown): ActiveCondition | null {
  if (v === null || v === undefined) return null;
  if (!isObject(v)) return null;
  const { id, headline, remainingCards } = v;
  if (typeof id !== "string" || !ECONOMIC_CONDITION_IDS.has(id)) return null;
  if (typeof headline !== "string") return null;
  if (!isFiniteNumber(remainingCards)) return null;
  const clamped = Math.max(0, Math.floor(remainingCards));
  if (clamped <= 0) return null;
  return {
    id: id as EconomicConditionId,
    headline,
    remainingCards: clamped,
  };
}

function validateCadence(v: unknown, playerTurn: number): PersistedCadence {
  // Cadence is best-effort: invalid or missing values fall back to the same
  // deterministic re-arms previously computed in `buildInitialState`. This
  // keeps legacy v3 saves loading cleanly even though they don't carry a
  // cadence block.
  const fallbackMiniGame = (() => {
    if (playerTurn < COIN_CATCHER_FIRST_INVITE_TURN) return COIN_CATCHER_FIRST_INVITE_TURN;
    return (
      (Math.floor(playerTurn / COIN_CATCHER_FIRST_INVITE_TURN) + 1) *
      COIN_CATCHER_FIRST_INVITE_TURN
    );
  })();
  const fallbackNews = Math.max(NEWS_SCROLL_INTERVAL_TURNS, playerTurn + NEWS_SCROLL_INTERVAL_TURNS);

  if (!isObject(v)) {
    return {
      nextMiniGameDueAt: fallbackMiniGame,
      nextNewsDueAt: fallbackNews,
      activeCondition: null,
    };
  }
  const nextMiniGameDueAt = isFiniteNumber(v.nextMiniGameDueAt)
    ? Math.max(1, Math.floor(v.nextMiniGameDueAt))
    : fallbackMiniGame;
  const nextNewsDueAt = isFiniteNumber(v.nextNewsDueAt)
    ? Math.max(1, Math.floor(v.nextNewsDueAt))
    : fallbackNews;
  const activeCondition = validateActiveCondition(v.activeCondition);
  return { nextMiniGameDueAt, nextNewsDueAt, activeCondition };
}

function validatePlayer(v: unknown): PlayerState | null {
  if (!isObject(v)) return null;

  const ageBand = validateAgeBand(v.ageBand ?? null);
  if (v.ageBand !== null && v.ageBand !== undefined && ageBand === null) {
    return null;
  }

  const avatar = validateAvatar(v.avatar ?? null);
  if (v.avatar !== null && v.avatar !== undefined && avatar === null) {
    return null;
  }

  const stats = validateStats(v.stats);
  if (!stats) return null;

  const unlockedBuildings = validateBuildings(v.unlockedBuildings);
  if (!unlockedBuildings) return null;

  const activePrep = validateActivePrep(v.activePrep ?? null);
  if (v.activePrep !== null && v.activePrep !== undefined && activePrep === null) {
    return null;
  }

  if (
    typeof v.name !== "string" ||
    !isFiniteNumber(v.xp) ||
    !isFiniteNumber(v.coins) ||
    !isFiniteNumber(v.level) ||
    !isFiniteNumber(v.turn) ||
    !isFiniteNumber(v.nextPrepDueAt) ||
    !isStringArray(v.completedQuestIds) ||
    !isStringArray(v.defeatedBosses) ||
    !isStringArray(v.recentEventIds) ||
    !isStringArray(v.seenEventIds) ||
    typeof v.kingdomSageEarned !== "boolean" ||
    typeof v.storyCompletionBonusPaid !== "boolean" ||
    !isStringArray(v.advisorsCollected) ||
    !isStringArray(v.equippedAdvisors) ||
    !isStringArray(v.cosmeticsOwned) ||
    !isStringRecord(v.equippedCosmetics) ||
    !isStringArray(v.bossesDefeated) ||
    !isFiniteNumber(v.impulseScore)
  ) {
    return null;
  }

  // Task #34 (v8) — kingdom-completion celebration flag. Backward-compatible:
  // a missing or malformed value defaults to FALSE so a brand-new save can
  // still earn the celebration, while the v7→v8 migration backfills TRUE for
  // saves that already have all 8 buildings maxed (so we don't retroactively
  // replay the moment).
  const kingdomCompleteCelebrated =
    typeof v.kingdomCompleteCelebrated === "boolean"
      ? v.kingdomCompleteCelebrated
      : false;

  // Task #37 (v9) — persistent "Kingdom Sovereign" record. `null` for any
  // save that hasn't reached the cap. When present, `turn` is the player's
  // turn count at the moment of the final purchase and `earnedAt` is the
  // wall-clock timestamp (Date.now()) so we can render "earned on turn 42"
  // and a relative "earned 3 days ago" without depending on transient
  // state. Malformed shapes silently fall back to null rather than failing
  // validation — losing the badge timestamp is preferable to nuking a
  // long-lived save.
  // Task #42 (v10) — last ISO week the Weekly Royal Briefing reveal fired.
  // Null on a brand-new save and on any save whose week-tracking field is
  // missing or malformed (so the next dashboard visit re-surfaces the
  // current week's briefing).
  const lastWeeklyBriefingIsoWeek =
    typeof v.lastWeeklyBriefingIsoWeek === "string" && /^\d{4}-W\d{2}$/.test(v.lastWeeklyBriefingIsoWeek)
      ? v.lastWeeklyBriefingIsoWeek
      : null;
  // Task #42 — the THEME id chosen at fire-time. We persist this because
  // `getThemeForIsoWeek(currentWeek, previousWeek)` can rotate to dodge a
  // back-to-back repeat, and the dashboard chip + tickPassiveIncome boost
  // must use that exact rotated theme, not a fresh lookup that lacks the
  // avoid-previous context. Null on a brand-new save or any save migrated
  // from before this field existed.
  const lastWeeklyBriefingThemeId =
    typeof v.lastWeeklyBriefingThemeId === "string" && v.lastWeeklyBriefingThemeId.length > 0
      ? v.lastWeeklyBriefingThemeId
      : null;

  let kingdomCompletedAt: { turn: number; earnedAt: number } | null = null;
  if (isObject(v.kingdomCompletedAt)) {
    const t = v.kingdomCompletedAt.turn;
    const e = v.kingdomCompletedAt.earnedAt;
    if (isFiniteNumber(t) && isFiniteNumber(e)) {
      kingdomCompletedAt = {
        turn: Math.max(0, Math.floor(t)),
        earnedAt: Math.max(0, Math.floor(e)),
      };
    }
  }

  // v6 fields — onboarding tutorial state. Backward-compatible: missing
  // fields on a migrated v5 save are filled in by `upgradeV5toV6` (which
  // sets onboardingCompleted=true for veterans). Malformed values fall
  // through to safe defaults rather than failing the whole load.
  const onboardingCompleted =
    typeof v.onboardingCompleted === "boolean" ? v.onboardingCompleted : true;
  const onboardingStep = isFiniteNumber(v.onboardingStep)
    ? Math.max(0, Math.floor(v.onboardingStep))
    : 0;
  const firstBuildingPurchasedAt = isFiniteNumber(v.firstBuildingPurchasedAt)
    ? Math.max(0, Math.floor(v.firstBuildingPurchasedAt))
    : undefined;

  // Task #26 (v7) — Royal Advisor pick. Defaults to Magnus when missing or
  // malformed so legacy saves and unknown future ids both fall back safely.
  const royalAdvisorId: "magnus" | "maeve" =
    v.royalAdvisorId === "maeve" ? "maeve" : "magnus";

  // v5 fields — backward-compatible. Missing fields on a freshly-migrated
  // save fall back to safe defaults (handled in `upgradeV4toV5`); a malformed
  // record fails the whole validation rather than silently dropping data.
  const ownedBuildings = validateOwnedBuildings(v.ownedBuildings ?? {});
  const coinsLifetimeEarned = isFiniteNumber(v.coinsLifetimeEarned)
    ? Math.max(0, Math.floor(v.coinsLifetimeEarned))
    : Math.max(0, Math.floor(isFiniteNumber(v.coins) ? v.coins : 0));
  const coinsLifetimeSpent = isFiniteNumber(v.coinsLifetimeSpent)
    ? Math.max(0, Math.floor(v.coinsLifetimeSpent))
    : 0;

  // Drop any quest/event IDs that no longer exist in the current concept
  // pool. This protects boss-unlock counts, event de-duplication, and
  // story-completion progress from orphan IDs left over by content edits
  // or schema bumps. Apply the Phase 1 remap before clamping.
  const knownQuestIds = new Set(QUEST_CONCEPTS.map((c) => c.id));
  const knownEventIds = new Set<string>([
    ...EVENT_CONCEPTS.map((c) => c.id),
    ...SWIPE_EVENTS.map((e) => e.id),
  ]);
  const completedQuestIds = v.completedQuestIds.filter((id) => knownQuestIds.has(id));
  const recentEventIds = v.recentEventIds
    .map(remapEventId)
    .filter((id) => knownEventIds.has(id));
  const seenEventIds = Array.from(
    new Set(v.seenEventIds.map(remapEventId).filter((id) => knownEventIds.has(id))),
  );

  // Task #38 (v10) — prestige (New Game+) state. Defaults to 0 / [] for any
  // save predating the feature; malformed shapes silently fall back to safe
  // defaults rather than failing the whole load.
  const prestigeCount = isFiniteNumber(v.prestigeCount)
    ? Math.max(0, Math.floor(v.prestigeCount))
    : 0;
  const prestigePerks = Array.isArray(v.prestigePerks)
    ? sanitizePrestigePerks(v.prestigePerks)
    : [];

  return {
    name: v.name,
    ageBand,
    avatar,
    xp: Math.max(0, Math.floor(v.xp)),
    coins: Math.max(0, Math.floor(v.coins)),
    level: Math.max(1, Math.floor(v.level)),
    completedQuestIds,
    unlockedBuildings,
    defeatedBosses: v.defeatedBosses,
    stats,
    turn: Math.max(0, Math.floor(v.turn)),
    recentEventIds,
    seenEventIds,
    kingdomSageEarned: v.kingdomSageEarned,
    storyCompletionBonusPaid: v.storyCompletionBonusPaid,
    activePrep,
    nextPrepDueAt: Math.max(1, Math.floor(v.nextPrepDueAt)),
    advisorsCollected: v.advisorsCollected,
    equippedAdvisors: v.equippedAdvisors.slice(0, 2),
    cosmeticsOwned: v.cosmeticsOwned,
    equippedCosmetics: v.equippedCosmetics,
    bossesDefeated: v.bossesDefeated,
    impulseScore: Math.max(0, Math.min(100, Math.round(v.impulseScore))),
    ownedBuildings,
    coinsLifetimeEarned,
    coinsLifetimeSpent,
    onboardingCompleted,
    onboardingStep,
    firstBuildingPurchasedAt,
    royalAdvisorId,
    kingdomCompleteCelebrated,
    kingdomCompletedAt,
    lastWeeklyBriefingIsoWeek,
    lastWeeklyBriefingThemeId,
    prestigeCount,
    prestigePerks,
    // Revision 19 — optional; older saves start with an empty journal.
    journal: sanitizeJournal(v.journal),
  };
}

// ─── Migrations ──────────────────────────────────────────────────────────────

function upgradeV1toV2(data: unknown): unknown {
  if (!isObject(data)) return null;
  const player = data.player;
  if (!isObject(player)) return null;
  return {
    version: 2,
    player: {
      ...player,
      seenEventIds: [],
      kingdomSageEarned: false,
      storyCompletionBonusPaid: false,
    },
  };
}

// V2 → V3: initialize new collection arrays for upcoming reward systems and
// the Impulse-Monster score. Prep fields are PRESERVED (Phase 4 will demote
// prep to an infrequent swipe variant; a future migration can drop them then).
// Apply the Phase 1 event-ID remap so saved progress survives a Phase 1 rename.
function upgradeV2toV3(data: unknown): unknown {
  if (!isObject(data)) return null;
  const player = data.player;
  if (!isObject(player)) return null;

  const recentEventIds = isStringArray(player.recentEventIds)
    ? player.recentEventIds.map(remapEventId)
    : [];
  const seenEventIds = isStringArray(player.seenEventIds)
    ? Array.from(new Set(player.seenEventIds.map(remapEventId)))
    : [];

  return {
    version: 3,
    player: {
      ...player,
      recentEventIds,
      seenEventIds,
      advisorsCollected: [],
      equippedAdvisors: [],
      cosmeticsOwned: [],
      equippedCosmetics: {},
      bossesDefeated: isStringArray(player.defeatedBosses) ? [...player.defeatedBosses] : [],
      impulseScore: 0,
    },
  };
}

// V3 → V4: introduces a top-level `cadence` block that persists three values
// previously held only in transient GameState — `nextMiniGameDueAt`,
// `nextNewsDueAt`, and `activeCondition`. We leave the field absent during
// the upgrade itself; `validateCadence` then synthesizes safe defaults from
// the player's current turn (matching the prior in-memory re-arm logic).
// The player block is unchanged.
function upgradeV3toV4(data: unknown): unknown {
  if (!isObject(data)) return null;
  return {
    version: 4,
    player: data.player,
    // cadence omitted on purpose — validator will fall back to defaults.
  };
}

// V4 → V5: introduces the Kingdom Upgrade Layer. Three new player fields are
// added with safe defaults:
//   • `ownedBuildings` → {} (no buildings owned yet; the new Build screen will
//     populate it as the player purchases tiers)
//   • `coinsLifetimeEarned` → backfilled to current coins (lower bound; we
//     don't know the true lifetime earnings for pre-v5 saves, but using
//     current coins is more useful for the coin-source tooltip than 0)
//   • `coinsLifetimeSpent` → 0 (no building purchases yet recorded)
// Cadence block is unchanged.
function upgradeV4toV5(data: unknown): unknown {
  if (!isObject(data)) return null;
  const player = data.player;
  if (!isObject(player)) return null;
  const currentCoins = isFiniteNumber(player.coins) ? Math.max(0, Math.floor(player.coins)) : 0;
  return {
    version: 5,
    player: {
      ...player,
      ownedBuildings: {},
      coinsLifetimeEarned: currentCoins,
      coinsLifetimeSpent: 0,
    },
    cadence: data.cadence,
  };
}

// V5 → V6 (v3 Task C): introduces the onboarding tutorial fields. Existing
// saves are treated as veterans — `onboardingCompleted` defaults to TRUE so
// the tutorial does not interrupt an in-progress game. Brand-new fresh
// saves go through `buildInitialPlayer()` which sets `onboardingCompleted`
// to FALSE, opting the player into the tutorial.
function upgradeV5toV6(data: unknown): unknown {
  if (!isObject(data)) return null;
  const player = data.player;
  if (!isObject(player)) return null;
  return {
    version: 6,
    player: {
      ...player,
      onboardingCompleted: true,
      onboardingStep: 0,
    },
    cadence: data.cadence,
  };
}

// V6 → V7 (Task #26): introduces the Royal Advisor pick. Existing saves
// default to Magnus so the player's experience is unchanged until they
// open the new Settings screen and swap to Maeve.
function upgradeV6toV7(data: unknown): unknown {
  if (!isObject(data)) return null;
  const player = data.player;
  if (!isObject(player)) return null;
  return {
    version: 7,
    player: {
      ...player,
      royalAdvisorId: "magnus",
    },
    cadence: data.cadence,
  };
}

// V7 → V8 (Task #34): introduces `kingdomCompleteCelebrated`. For migrated
// saves, backfill TRUE when every building is already at tier 3 so the
// player isn't surprised by the celebration on their next purchase (there
// won't be one). For all other migrated saves the flag is FALSE — the
// celebration will fire the next time they max the last building.
function upgradeV7toV8(data: unknown): unknown {
  if (!isObject(data)) return null;
  const player = data.player;
  if (!isObject(player)) return null;
  const owned = isObject(player.ownedBuildings)
    ? (player.ownedBuildings as Record<string, unknown>)
    : {};
  const allMaxed = KINGDOM_BUILDINGS.every(
    (b) => Number(owned[b.id]) === 3,
  );
  return {
    version: 8,
    player: {
      ...player,
      kingdomCompleteCelebrated: allMaxed,
    },
    cadence: data.cadence,
  };
}

// V8 → V9 (Task #37): introduces `kingdomCompletedAt`. For saves where the
// celebration has already fired (`kingdomCompleteCelebrated === true`) we
// backfill `{ turn: player.turn, earnedAt: Date.now() }` so veteran
// sovereigns still earn the persistent badge. The exact original turn is
// unknown, so the current turn is used as a best-effort lower bound — the
// alternative is silently hiding the badge from players who already
// completed their kingdom, which is worse than a slightly-late timestamp.
// For every other migrated save the field is null and will be set the
// instant the player lands the final tier-3 purchase.
function upgradeV8toV9(data: unknown): unknown {
  if (!isObject(data)) return null;
  const player = data.player;
  if (!isObject(player)) return null;
  const alreadyCelebrated = player.kingdomCompleteCelebrated === true;
  const playerTurn = isFiniteNumber(player.turn)
    ? Math.max(0, Math.floor(player.turn))
    : 0;
  return {
    version: 9,
    player: {
      ...player,
      kingdomCompletedAt: alreadyCelebrated
        ? { turn: playerTurn, earnedAt: Date.now() }
        : null,
    },
    cadence: data.cadence,
  };
}

function migrate(raw: unknown): AnyPersistedSave | null {
  if (!isObject(raw)) return null;
  const version = raw.version;
  if (!isFiniteNumber(version)) return null;

  let current: { version: number; data: unknown } = { version, data: raw };

  if (current.version === 1) {
    const upgraded = upgradeV1toV2(current.data);
    if (!upgraded) return null;
    current = { version: 2, data: upgraded };
  }

  if (current.version === 2) {
    const upgraded = upgradeV2toV3(current.data);
    if (!upgraded) return null;
    current = { version: 3, data: upgraded };
  }

  if (current.version === 3) {
    const upgraded = upgradeV3toV4(current.data);
    if (!upgraded) return null;
    current = { version: 4, data: upgraded };
  }

  if (current.version === 4) {
    const upgraded = upgradeV4toV5(current.data);
    if (!upgraded) return null;
    current = { version: 5, data: upgraded };
  }

  if (current.version === 5) {
    const upgraded = upgradeV5toV6(current.data);
    if (!upgraded) return null;
    current = { version: 6, data: upgraded };
  }

  if (current.version === 6) {
    const upgraded = upgradeV6toV7(current.data);
    if (!upgraded) return null;
    current = { version: 7, data: upgraded };
  }

  if (current.version === 7) {
    const upgraded = upgradeV7toV8(current.data);
    if (!upgraded) return null;
    current = { version: 8, data: upgraded };
  }

  if (current.version === 8) {
    const upgraded = upgradeV8toV9(current.data);
    if (!upgraded) return null;
    current = { version: 9, data: upgraded };
  }

  if (current.version === 9) {
    const upgraded = upgradeV9toV10(current.data);
    if (!upgraded) return null;
    current = { version: 10, data: upgraded };
  }

  if (current.version !== CURRENT_SCHEMA_VERSION) {
    // Unknown future version (newer than this build) — wipe rather than risk
    // corrupt state.
    return null;
  }

  if (!isObject(current.data)) return null;
  const player = validatePlayer((current.data as Record<string, unknown>).player);
  if (!player) return null;
  const cadence = validateCadence(
    (current.data as Record<string, unknown>).cadence,
    player.turn,
  );

  return { version: 10, player, cadence };
}

// V9 → V10 — merges Task #42 (Weekly Royal Briefing) and Task #38 (New
// Game+ / Prestige) defaults onto migrating saves. Both features ship in
// the v10 schema bump; backfilling null / 0 / [] means a veteran loads
// cleanly and the next dashboard visit / first kingdom-complete moment
// surfaces each feature naturally.
function upgradeV9toV10(data: unknown): unknown {
  if (!isObject(data)) return null;
  const player = data.player;
  if (!isObject(player)) return null;
  return {
    version: 10,
    player: {
      ...player,
      lastWeeklyBriefingIsoWeek: null,
      lastWeeklyBriefingThemeId: null,
      prestigeCount: 0,
      prestigePerks: [],
    },
    cadence: data.cadence,
  };
}

// ─── Public API ──────────────────────────────────────────────────────────────

export interface LoadedSave {
  player: PlayerState;
  cadence: PersistedCadence;
}

export function loadSave(): LoadedSave | null {
  if (!isBrowser()) return null;
  let rawString: string | null;
  try {
    rawString = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!rawString) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawString);
  } catch {
    clearSave();
    return null;
  }

  const migrated = migrate(parsed);
  if (!migrated) {
    clearSave();
    return null;
  }
  return { player: migrated.player, cadence: migrated.cadence };
}

export function saveGame(player: PlayerState, cadence: PersistedCadence): void {
  if (!isBrowser()) return;
  const payload: PersistedSaveV10 = {
    version: CURRENT_SCHEMA_VERSION,
    player,
    cadence,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Quota exceeded or storage disabled — swallow.
  }
}

export function clearSave(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

export function buildInitialPlayer(): PlayerState {
  return {
    name: "Hero",
    ageBand: null,
    avatar: null,
    xp: 0,
    coins: 0,
    level: 1,
    completedQuestIds: [],
    unlockedBuildings: [],
    defeatedBosses: [],
    stats: { ...INITIAL_STATS },
    turn: 0,
    recentEventIds: [],
    seenEventIds: [],
    kingdomSageEarned: false,
    storyCompletionBonusPaid: false,
    activePrep: null,
    nextPrepDueAt: rollNextPrepGap(),
    advisorsCollected: [],
    equippedAdvisors: [],
    cosmeticsOwned: [],
    equippedCosmetics: {},
    bossesDefeated: [],
    impulseScore: 0,
    ownedBuildings: {},
    coinsLifetimeEarned: 0,
    coinsLifetimeSpent: 0,
    // v3 Task C — a brand-new save opts the player into the onboarding
    // tutorial. Existing saves migrated from v5 are flipped to TRUE so
    // veterans don't get retroactively interrupted.
    onboardingCompleted: false,
    onboardingStep: 0,
    // Task #26 — default Royal Advisor pick. Players can change this from
    // the onboarding advisor step or the new Dashboard ⚙️ Settings screen.
    royalAdvisorId: "magnus",
    // Task #34 — fresh saves haven't reached the kingdom-completion
    // milestone yet, so the celebration is still available.
    kingdomCompleteCelebrated: false,
    // Task #37 — persistent Sovereign record. Null until the player lands
    // the final tier-3 purchase that fills the kingdom.
    kingdomCompletedAt: null,
    // Task #42 — null until the first dashboard visit fires this week's
    // Royal Briefing reveal. `lastWeeklyBriefingThemeId` records the exact
    // theme chosen (after collision-avoid rotation) so the dashboard chip +
    // passive boost always agree with the reveal that fired.
    lastWeeklyBriefingIsoWeek: null,
    lastWeeklyBriefingThemeId: null,
    // Task #38 — fresh saves have never prestiged.
    prestigeCount: 0,
    prestigePerks: [],
    journal: [],
  };
}

/**
 * Smoke check: build a minimal V1 save in memory, run it through `migrate()`,
 * and return the resulting player. Useful for `__gamifinancial.smokeMigration()`
 * in the dev console; not used at runtime. Importable from a debug screen.
 */
export function __smokeTestMigration(): PlayerState | null {
  const v1: unknown = {
    version: 1,
    player: {
      name: "Hero",
      ageBand: "14-17",
      avatar: { id: "a", name: "A", emoji: "🦁", description: "x", color: "blue" },
      xp: 50,
      coins: 10,
      level: 1,
      completedQuestIds: [],
      unlockedBuildings: [],
      defeatedBosses: [],
      stats: { ...INITIAL_STATS },
      turn: 3,
      recentEventIds: [],
      activePrep: null,
      nextPrepDueAt: 4,
    },
  };
  const result = migrate(v1);
  return result?.player ?? null;
}

// Expose smoke test on window so a developer can invoke it from the console.
if (typeof window !== "undefined") {
  (window as unknown as { __gamifinancialMigration?: unknown }).__gamifinancialMigration = {
    smokeTest: __smokeTestMigration,
    currentSchemaVersion: CURRENT_SCHEMA_VERSION,
  };
}
