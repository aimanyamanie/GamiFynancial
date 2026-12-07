import { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef, ReactNode } from "react";
import { GUIDE_SEEN_KEY } from "../data/howToPlay";
import type { AgeBand, Avatar } from "../data/avatars";
import { getAgeBandMeta, startingStatsFor } from "../data/avatars";
import type { Quest, QuestWorld } from "../data/quests";
import type { KingdomStats, StatKey } from "../data/kingdomStats";
import { applyDelta } from "../data/kingdomStats";
import type { KingdomEvent, EventChoice, AppliedDelta } from "../data/kingdomEvents";
import { describeDelta } from "../data/kingdomEvents";
import {
  getAgeAwareQuestPool,
  QUEST_CONCEPTS,
} from "../data/ageContent";
import { SWIPE_EVENTS, getArcEvents } from "../data/swipeEvents";
import {
  QUEST_AGE_BAND,
  QUEST_ARC_ID,
  QUEST_BUILD,
  QUEST_REPLACED_CARD_IDS,
  chooseQuest,
  continueQuest,
  questKingdomDelta,
  questImpulseDelta,
  questLesson,
  questScore,
  startQuest as startCashflowQuestState,
} from "../../../../lib/cashflow-quest.mjs";
import type { TrialState } from "../../../../lib/trial-protocol.mjs";
import {
  answerJournal as answerJournalPrompt,
  questJournalPrompt,
  reviewJournalPrompt,
  type JournalEntry,
  type JournalPrompt,
} from "../../../../lib/kingdom-journal.mjs";
import { getSwipeEventById } from "../data/swipeEvents";

// Phase 1 — story completion is now anchored to the swipe pool, not the
// legacy `EVENT_CONCEPTS` count. The main loop only ever pulls from
// `SWIPE_EVENTS`, so progress + completion must be measured against it.
const SWIPE_EVENT_IDS = new Set(SWIPE_EVENTS.map((e) => e.id));
const TOTAL_STORY_EVENTS = SWIPE_EVENTS.length;
function getStoryProgress(seenEventIds: string[]): {
  seen: number;
  total: number;
  isComplete: boolean;
} {
  const seen = seenEventIds.filter((id) => SWIPE_EVENT_IDS.has(id)).length;
  return { seen, total: TOTAL_STORY_EVENTS, isComplete: seen >= TOTAL_STORY_EVENTS };
}
import type { StrategyScore } from "../data/strategyScore";
import { computeStrategyScore } from "../data/strategyScore";
import type { ActivePrep } from "../data/prepStrategies";
import { track as trackTelemetry } from "../services/telemetry";
import { awardCoins, emitCoinAward } from "../services/coinAwards";
import {
  getBuilding,
  nextPurchasableTier,
  KINGDOM_BUILDINGS,
  type BuildingId,
  type BuildingTier,
} from "../data/kingdomBuildings";
import { playSfx } from "../services/audio";
import {
  buildInitialPlayer,
  clearSave,
  loadSave,
  saveGame,
} from "../lib/persistence";
import type { SwipeEvent, AllocationChallenge, DialogueScene, StatDelta } from "../types/interactions";
import { resolveSwipeOutcome, adaptSwipeForAgeBand } from "../services/decisionOutcomeEngine";
import { calculateAllocationDeltas, adaptAllocationForAgeBand } from "../services/resourceAllocationEngine";
import { adaptDialogueForAgeBand } from "../services/dialogueEventAdapter";
import {
  pickNextSwipeEvent,
  getArcCard,
} from "../data/swipeEvents";
import { ALLOCATION_CHALLENGES } from "../data/allocationChallenges";
import { IMPULSE_MONSTER_ROUNDS } from "../data/bossBattles/impulseMonsterBattle";
import {
  computeImpulseDelta,
  IMPULSE_REACTION_THRESHOLD,
  pickImpulseLine,
  type ImpulseReactionKind,
} from "../data/impulseMonster";
import { CAMEO_CHARACTERS } from "../data/characters";
// Phase 4 — reward systems: advisor packs, cosmetic chests, news scrolls.
import {
  pickAdvisorForPack,
  DUPLICATE_ADVISOR_COIN_VALUE,
  MAX_EQUIPPED_ADVISORS,
} from "../data/advisors";
import {
  pickCosmeticForChest,
  COSMETIC_CHEST_QUEST_MILESTONE,
  type CosmeticSlot,
} from "../data/cosmetics";
import {
  pickCondition,
  pickHeadline,
  getCondition,
  CONDITION_DURATION_CARDS,
  NEWS_SCROLL_INTERVAL_TURNS,
  type EconomicConditionId,
} from "../data/economicConditions";
import { applyEquippedBuffs } from "../services/advisorBuffs";
// Task #42 — Weekly Royal Briefing (wall-clock, ISO-week-keyed).
import {
  getIsoWeekKey,
  getThemeForIsoWeek,
  getWeeklyTheme,
  formatIsoWeekLabel,
  WEEKLY_PERK_BOOST_FACTOR,
  type WeeklyTheme,
} from "../data/weeklyThemes";
import {
  WEEKLY_BRIEFING_ENABLED,
  WEEKLY_BRIEFING_REAL_WORLD_ENABLED,
  WEEKLY_BRIEFING_REAL_WORLD_ENDPOINT,
  WEEKLY_BRIEFING_REAL_WORLD_FETCH_TIMEOUT_MS,
} from "../config/designRules";
// Phase 5 — boss encounters + Coin Catcher mini-game cadence.
import {
  BOSSES,
  getBoss,
  type BossId,
} from "../data/bosses";
import {
  BOSS_QUEST_THRESHOLD,
  COIN_CATCHER_FIRST_INVITE_TURN,
  INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD,
  rollNextCoinCatcherGap,
} from "../config/phase5Tuning";
// v3 Task B — perk resolution surface.
import {
  tickPassiveIncome,
  getMaxAdvisorSlots,
  getBossUnlockedByBuilding,
  getCardPoolUnlocks,
  getCoinCatcherTurnsOff,
  getCoinCatcherCoinBonus,
  getQuestXpBuff,
  getStatFloors,
  getImpulseSuppressionPercent,
  type PassiveTickResult,
} from "../services/buildingPerks";
// Task #38 — prestige (New Game+) perk registry.
import {
  PRESTIGE_PERK_CYCLE,
  nextPrestigePerk,
} from "../data/prestigePerks";

const CAMEO_IDS = new Set(CAMEO_CHARACTERS.map((c) => c.id));

// Phase 4 — pending reward queue. Each turn that earns a reward enqueues
// one entry; the dashboard surfaces them head-first as overlay reveals
// and `dismissPendingReward()` shifts the head off. The queue lives on
// GameState (transient) so a refresh during a reveal just clears it —
// the underlying collections (advisorsCollected / cosmeticsOwned) are
// already persisted by the time the reveal renders.
export type PendingReward =
  | { kind: "advisorPack"; advisorId: string; isDuplicate: boolean; ownedCount: number; /** Revision 6: already opened in the tutorial, so show the card without the sealed step. */ opened?: boolean }
  | { kind: "newsScroll"; conditionId: EconomicConditionId; headline: string; biasedCardCount: number }
  | { kind: "cosmeticChest"; itemId: string; isDuplicate: boolean; ownedCount: number }
  /**
   * Task #42 — Weekly Royal Briefing. Fired once per ISO week the first
   * time the dashboard mounts. Re-uses NewsScrollReveal with `variant="weekly"`
   * and the same swipe-bias system as the turn-based scroll (i.e. seeds an
   * ActiveCondition for the next `biasedCardCount` swipes). `amplifierText`
   * + `amplifiedBuildingIds` drive the dashboard perk-boost chip and the
   * `tickPassiveIncome` boost respectively.
   */
  | {
      kind: "weeklyBriefing";
      themeId: string;
      isoWeek: string;
      conditionId: EconomicConditionId;
      headline: string;
      biasedCardCount: number;
      amplifierText: string;
      amplifiedBuildingIds: readonly BuildingId[];
      weekLabel: string;
    };

export interface ActiveCondition {
  id: EconomicConditionId;
  headline: string;
  /** Cards remaining over which this condition biases swipe outcomes. */
  remainingCards: number;
}

export interface Building {
  name: string;
  world: QuestWorld;
  unlockedAt: number;
}

export interface PlayerState {
  name: string;
  ageBand: AgeBand | null;
  avatar: Avatar | null;
  xp: number;
  coins: number;
  level: number;
  completedQuestIds: string[];
  unlockedBuildings: Building[];
  defeatedBosses: string[];
  /** Living-kingdom stats — drives the simulator dashboard. */
  stats: KingdomStats;
  /** 1-indexed turn counter for the simulator. */
  turn: number;
  /** IDs of recent events, used to avoid back-to-back repeats. */
  recentEventIds: string[];
  /**
   * Lifetime list of event concept IDs the player has experienced. Drives
   * the story-progress pill and the one-shot Kingdom Complete celebration.
   * Persisted across sessions; cleared by Reset Kingdom.
   */
  seenEventIds: string[];
  /** True after the player earns the one-time "Kingdom Sage" badge. */
  kingdomSageEarned: boolean;
  /**
   * True after the +250 coin story-completion bonus has been paid out.
   * Doubles as the "completion celebration already happened" flag — once
   * set, startNextTurn no longer routes to the Kingdom Complete screen,
   * so Replay Stories works freely.
   */
  storyCompletionBonusPaid: boolean;
  /** Currently-active "Prepare Before the Storm" preparation, if any. */
  activePrep: ActivePrep | null;
  /** Turn number at which the next prep moment should appear. */
  nextPrepDueAt: number;
  // ─── v3 (Phase 0) — collection arrays for upcoming reward systems ───────
  // These fields land here at Phase 0 so the persistence layer is stable
  // before Phases 3–5 wire up the UI. They start empty and are not yet
  // mutated by gameplay; downstream phases will populate them.
  /** Advisor character IDs the player has collected via Advisor Packs (Phase 4). */
  advisorsCollected: string[];
  /** Up-to-2 equipped advisor IDs (Phase 4). */
  equippedAdvisors: string[];
  /** Cosmetic item IDs unlocked via quest milestones (Phase 4). */
  cosmeticsOwned: string[];
  /** Equipped cosmetic per slot, e.g. { flag: "blue-banner" } (Phase 4). */
  equippedCosmetics: Record<string, string>;
  /** Boss IDs defeated under the new boss roster (Phase 5). Mirrors `defeatedBosses` for the new system. */
  bossesDefeated: string[];
  /** Cumulative Impulse Monster score, 0–100 (Phase 3 mascot). */
  impulseScore: number;
  // ─── v5 (Kingdom Upgrade Layer) — coin purpose ─────────────────────────
  /**
   * Owned building tiers — map from `BuildingId` to the highest tier the
   * player has purchased (1, 2, or 3). Absent entries = building not yet
   * built. Drives the BuildKingdomScreen, the kingdom scene composition,
   * and passive-perk aggregation (`collectActivePerks`).
   */
  ownedBuildings: Partial<Record<BuildingId, BuildingTier>>;
  /**
   * Running total of coins ever awarded to the player across all sources.
   * Backfilled on v4→v5 migration to the player's current `coins` (a safe
   * lower bound — actual lifetime earnings are unknown for pre-v5 saves).
   * Mutated by `awardCoins` once Task B wires the lifetime side-effect.
   */
  coinsLifetimeEarned: number;
  /**
   * Running total of coins ever SPENT on building tier purchases.
   * Used by Task B's "Kingdom Investment" tooltip and the v3 onboarding's
   * first-build celebration copy. Starts at 0.
   */
  coinsLifetimeSpent: number;
  // ─── v6 (Task C — onboarding tutorial) ─────────────────────────────────
  /**
   * True once the player has either (a) finished the tutorial via
   * `completeTutorial()` or (b) been migrated from a pre-v6 save (veterans
   * are grandfathered out of the tutorial). Drives the post-onboarding
   * route in `completeOnboarding` and the rehydrate route in `loadInitialState`.
   */
  onboardingCompleted: boolean;
  /** 0-indexed step within the tutorial state machine. Persisted so closing the tab mid-flow resumes in place. */
  onboardingStep: number;
  /** Turn number at which the player first purchased any building. Anchors the "time to first build" KPI. */
  firstBuildingPurchasedAt?: number;
  // ─── v7 (Task #26 — Royal Advisor pick) ────────────────────────────────
  /**
   * The player's chosen Royal Advisor. Defaults to `"magnus"` on fresh
   * saves and on v6→v7 migration. Mutated by `setRoyalAdvisor`, which is
   * called from the onboarding "advisor" step and the Dashboard Settings
   * screen.
   */
  royalAdvisorId: "magnus" | "maeve";
  // ─── v8 (Task #34 — kingdom-wide completion celebration) ────────────────
  /**
   * True once the player has seen the one-shot "Your kingdom is at its peak"
   * overlay that fires when every building in `KINGDOM_BUILDINGS` reaches
   * tier 3. Flipped to true the moment the celebration is queued (inside
   * `purchaseBuildingTier`) so a refresh during or right after the overlay
   * cannot replay it across sessions. Reset by `resetKingdom`.
   */
  kingdomCompleteCelebrated: boolean;
  // ─── v9 (Task #37 — persistent Kingdom Sovereign record) ────────────────
  /**
   * Permanent record of when the player first maxed every building. `null`
   * until the final tier-3 purchase fires the celebration; set to
   * `{ turn, earnedAt }` at the same moment `kingdomCompleteCelebrated`
   * flips to true (see `purchaseBuildingTier`). Rendered as a "★ Kingdom
   * Sovereign" chip on the dashboard + BuildKingdomScreen so the milestone
   * has a resting-state home, not just a one-shot overlay. `earnedAt` is
   * a `Date.now()` epoch ms. Reset by `resetKingdom`.
   */
  kingdomCompletedAt: { turn: number; earnedAt: number } | null;
  /**
   * Task #42 — most recent ISO-week key (YYYY-Www) on which the Weekly
   * Royal Briefing fired for this save. Null on a brand-new save. The
   * dashboard reads this on mount and only enqueues a weekly reward when
   * the current ISO-week key differs (so at most one briefing per save
   * per week, no matter how many times the dashboard remounts).
   */
  lastWeeklyBriefingIsoWeek: string | null;
  /**
   * Task #42 — id of the WeeklyTheme actually chosen the last time the
   * briefing fired. Persisted alongside `lastWeeklyBriefingIsoWeek` because
   * `getThemeForIsoWeek` can rotate to dodge a back-to-back repeat — the
   * dashboard chip + `tickPassiveIncome` boost must always use this exact
   * stored theme, not a fresh lookup that doesn't know the previous week.
   * Null on a brand-new save or on any save migrated from before v10.
   */
  lastWeeklyBriefingThemeId: string | null;
  // ─── Task #38 — New Game+ / Prestige ────────────────────────────────────
  /**
   * Number of times the player has tapped "Begin a new reign" — i.e. how
   * many full kingdom-completion cycles they've burned through. Increments
   * by 1 inside `beginNewReign`. Drives the cycling perk grant and the
   * prestige-count chip on the BuildKingdomScreen. Defaults to 0.
   */
  prestigeCount: number;
  /**
   * Ordered list of prestige perk ids the player has earned, one per past
   * reset. Persisted (so a reload preserves the exact perks even if the
   * cycle order changes in a future build). The aggregator
   * `getPrestigeBonuses` (in `data/prestigePerks.ts`) collapses this into
   * { passiveCoins, advisorSlots, questXpBuffFrac }. Defaults to [].
   */
  prestigePerks: string[];
  /** Revision 19 — Kingdom Journal: the player's own takeaways (newest last). */
  journal: JournalEntry[];
}

export interface GameState {
  player: PlayerState;
  currentScreen: Screen;
  activeQuest: Quest | null;
  lastQuestResult: QuestResult | null;
  /** Currently-active simulator event being decided. */
  activeEvent: KingdomEvent | null;
  /** Result of the most recent decision, shown on the consequence screen. */
  lastDecision: DecisionResult | null;
  /** Latest strategy score, shown after every 5 turns. */
  lastStrategyScore: StrategyScore | null;
  /** Active swipe event for swipe interaction mode. */
  activeSwipeEvent: SwipeEvent | null;
  /** Active allocation challenge for allocation interaction mode. */
  activeAllocation: AllocationChallenge | null;
  /** Active dialogue scene for dialogue interaction mode. */
  activeDialogue: DialogueScene | null;
  /** Boss battle dialogue rounds. */
  activeBossRounds: DialogueScene[] | null;
  /** Boss ID for active boss battle. */
  activeBossId: string | null;
  /**
   * Phase 1 — transient state tracking the in-flight mini-arc, if any. Cleared
   * on page refresh; abandoning an arc mid-flight just resumes the standalone
   * pool. `branchKey` carries the chosen-side key from card 1 to gate cards
   * 2/3.
   */
  activeArc: { arcId: string; nextStep: 2 | 3; branchKey?: string } | null;
  /**
   * Post-pilot revision — in-flight cash-flow quest (the pilot's version B storyline),
   * which replaces the original First Job arc for ages 18–20. Transient like activeArc:
   * a page refresh drops it and the arc is offered again later.
   */
  activeCashflowQuest: TrialState | null;
  /** Revision 19 — reflection prompt waiting to be shown (transient). */
  pendingJournal: JournalPrompt | null;
  /**
   * Phase 1 — queue of delayed consequences awaiting their fire-turn. Each
   * entry is applied when the player's `turn` reaches `fireOnTurn`. Transient.
   */
  delayedQueue: Array<{ fireOnTurn: number; delta: StatDelta; message: string }>;
  /**
   * Phase 2 — per-stat changes from the most recent swipe decision (after
   * delayed-fire merging + clamping). Surfaced inside the Ledger panel and
   * used by the KingdomScene to guarantee a visible reaction on every swipe
   * even when no threshold band is crossed. Transient (resets on refresh).
   */
  lastTurnDeltas: Partial<Record<StatKey, number>> | null;
  /**
   * Monotonic counter that bumps every time `lastTurnDeltas` is set.
   * KingdomScene listens on this to retrigger its one-shot per-swipe pulse
   * even when the same stat moves the same direction twice in a row.
   */
  lastTurnDeltasSeq: number;
  /**
   * Phase 3 — one-shot Impulse Monster reaction emitted by the most recent
   * swipe (or prep selection) whose impulse delta crossed the threshold.
   * The dashboard reads `seq` and renders a popup; consumers should bump
   * the seq to trigger a re-render even on identical lines. Transient.
   */
  lastImpulseEvent: { kind: ImpulseReactionKind; line: string; seq: number } | null;
  /**
   * Phase 4 — queue of pending reward reveals. The dashboard renders
   * `pendingRewards[0]` as a full-screen overlay; `dismissPendingReward()`
   * shifts the head off so the next one (if any) takes its place. Transient.
   */
  pendingRewards: PendingReward[];
  /**
   * Phase 4 — active economic condition biasing the next N swipe outcomes.
   * Set when a news scroll fires; remainingCards decrements per swipe and
   * the entry clears when it hits zero. Transient (refresh = no bias).
   */
  activeCondition: ActiveCondition | null;
  /**
   * Phase 4 — turn number on which the next news scroll should fire. We
   * arm it on first onboarding (~turn 7) and re-arm with NEWS_SCROLL_INTERVAL_TURNS
   * ± 1 jitter each time a scroll fires. Transient.
   */
  nextNewsDueAt: number;
  /**
   * Phase 5 — currently-active boss encounter (the new boss roster). Set by
   * `startBossEncounter`, cleared by `completeBossEncounter`. Distinct from
   * the legacy dialogue-mode `activeBossId` used for the Impulse Monster.
   */
  activeBossEncounter: { bossId: BossId } | null;
  /**
   * Phase 5 — turn number on which the next Coin Catcher invite should fire
   * inside `continueAfterConsequence`. Initialized to COIN_CATCHER_FIRST_INVITE_TURN
   * and re-rolled to `turn + rollNextCoinCatcherGap()` after every accept/decline.
   * Transient (re-armed on refresh from the player's current turn).
   */
  nextMiniGameDueAt: number;
  /**
   * v3 Task B — last turn's passive-income breakdown, displayed on the
   * dashboard for one frame after the turn ticks. `null` means either no
   * turn has ticked since last render or the player has no income-bearing
   * buildings. Transient (refresh clears it; the underlying coins are
   * persisted).
   */
  lastPassiveIncome: PassiveTickResult | null;
  /**
   * Task #17 — one-shot record of the most recent successful building
   * purchase, surfaced as a transient so the shared `KingdomUpgradeReveal`
   * can be rendered globally from any screen that calls
   * `purchaseBuildingTier` (Build Kingdom grid, detail modal, future
   * tutorial-driven first build, etc.). `seq` bumps on every set so a
   * second purchase with identical building/tier still re-triggers the
   * reveal. `null` means no celebration is pending. Cleared via
   * `dismissBuildingPurchaseReveal()` after the overlay finishes.
   */
  lastBuildingPurchase:
    | {
        buildingId: BuildingId;
        tier: 1 | 2 | 3;
        cost: number;
        seq: number;
        /**
         * Task #31 — true on the player's first-ever building purchase so the
         * shared reveal overlay can play the extended "teaches the language"
         * variant (longer duration, larger sparkle). Mirrors the
         * `firstEverPurchase` flag already passed to `building.purchased`
         * telemetry, so a refresh during the reveal still classifies it
         * correctly even if subsequent purchases land first.
         */
        firstEver: boolean;
      }
    | null;
  /**
   * Task #34 — transient one-shot record of the moment the player just
   * maxed every building in `KINGDOM_BUILDINGS`. Set by
   * `purchaseBuildingTier` on the final purchase that lands the kingdom
   * at all-T3 (and only when `player.kingdomCompleteCelebrated` was still
   * false). The global reveal host renders the "Your kingdom is at its
   * peak" overlay from this and `dismissKingdomCompleteReveal()` clears
   * it. The persisted `kingdomCompleteCelebrated` flag is flipped to true
   * at the same moment so a refresh during the celebration cannot replay
   * it. `seq` bumps so the demo screen can re-fire the overlay on demand
   * even if a previous run is still in state.
   */
  kingdomCompletePending:
    | {
        turn: number;
        coinsLifetimeSpent: number;
        seq: number;
      }
    | null;
}

export type Screen =
  | "onboarding"
  | "dashboard"
  | "prep"
  | "event"
  | "consequence"
  | "strategyScore"
  | "kingdom"
  | "quest"
  | "feedback"
  | "fundManager"
  | "bossBattle"
  | "kingdomComplete"
  | "swipeEvent"
  | "allocationChallenge"
  | "dialogueScene"
  // Post-pilot revision — the cash-flow quest (pilot version B inside the full game).
  | "cashflowQuest"
  | "advisorCollection"
  | "wardrobe"
  | "coinCatcher"
  | "bossEncounter"
  // v3 — Kingdom Upgrade Layer: dedicated screen for browsing the 8-building
  // roster and purchasing the next available tier on any building.
  | "buildKingdom"
  // v3 Task C — onboarding tutorial state machine. Driven by
  // `player.onboardingStep` (0..N). Exits to `dashboard` once the
  // controller calls `completeTutorial()`.
  | "tutorial"
  // Task #26 — Settings screen (entered from the Dashboard ⚙️ button).
  // Currently exposes the Royal Advisor picker; future toggles can live here.
  | "settings"
  // Revision 19 — Kingdom Journal reflection pause and journal list.
  | "journal";

export interface QuestResult {
  quest: Quest;
  /** ID of the option the player selected (shuffle-safe, matches QuestOption.id). */
  selectedOptionId: string;
  isCorrect: boolean;
  xpGained: number;
  coinsGained: number;
  oldLevel: number;
  newLevel: number;
  newBuildingUnlocked: string | null;
}

export interface DecisionResult {
  event: KingdomEvent;
  choice: EventChoice;
  choiceIndex: number;
  deltas: AppliedDelta[];
  before: KingdomStats;
  after: KingdomStats;
  xpGained: number;
  coinsGained: number;
  oldLevel: number;
  newLevel: number;
  turn: number;
  /** Phase 1 — advisor reaction text to surface alongside the consequence. */
  advisorReaction?: string;
  /** Phase 1 — delayed consequences that fired this turn. */
  delayedFires?: Array<{ message: string; delta: StatDelta }>;
}

export interface BossBattleReward {
  xpGained: number;
  coinsGained: number;
  buildingUnlocked: string;
  unlockedInvestmentIsland: boolean;
  oldLevel: number;
  newLevel: number;
}

interface GameContextValue {
  state: GameState;
  /** Wipe the saved game and return to onboarding. */
  resetKingdom: () => void;
  completeOnboarding: (ageBand: AgeBand, avatar: Avatar) => void;
  /**
   * Task #26 — set the player's Royal Advisor pick. Fires
   * `advisor.selected` telemetry with the source ("onboarding" or
   * "settings"). No-op if the id matches the current pick.
   */
  setRoyalAdvisor: (
    id: "magnus" | "maeve",
    source: "onboarding" | "settings",
  ) => void;
  /**
   * Change the player's age band after onboarding (used for the in-game
   * "Switch Mode" toggle so players can experience Explorer / Builder /
   * Analyst content without restarting). Recent-event memory is cleared so
   * the next event reflects the newly-selected band.
   */
  setAgeBand: (ageBand: AgeBand) => void;
  navigateTo: (screen: Screen) => void;
  startQuest: (quest: Quest) => void;
  submitAnswer: (optionId: string) => void;
  backToKingdom: () => void;
  completeBossBattle: (won: boolean) => BossBattleReward | null;
  /** Simulator: start the next turn. */
  startNextTurn: () => void;
  /** Simulator: apply a chosen decision and show the consequence screen. */
  submitDecision: (choiceIndex: number) => void;
  /** Adventure: submit a swipe decision (left/right). */
  submitSwipeDecision: (direction: "left" | "right") => void;
  /** Adventure: submit an allocation challenge result. */
  submitAllocation: (allocation: Record<string, number>) => void;
  /** Cash-flow quest: start (or resume) it directly, e.g. from the dashboard. Ages 18–20 only. */
  startCashflowQuest: () => void;
  /** Cash-flow quest: pick an option on the current decision. */
  chooseCashflowQuest: (choiceId: string) => void;
  /** Cash-flow quest: move from the "what happened" panel to the next decision. */
  continueCashflowQuest: () => void;
  /** Cash-flow quest: apply the finished quest to the kingdom and show the consequence screen. */
  completeCashflowQuest: () => void;
  /** Revision 19 — answer the Kingdom Journal prompt (a choice or own words). */
  submitJournal: (answer: { optionId: string } | { ownWords: string }) => void;
  /** Revision 19 — leave the Kingdom Journal prompt without answering. */
  skipJournal: () => void;
  /** Adventure: submit a dialogue choice. */
  submitDialogueChoice: (choiceIndex: number) => void;
  /** Adventure: start an allocation challenge. */
  startAllocationChallenge: (challengeId: string) => void;
  /** Adventure: start a boss battle with dialogue rounds. */
  startBossBattle: (bossId: string) => void;
  /** Adventure: complete a dialogue-based boss battle. */
  completeBossBattleDialogue: (results: { choiceIndices: number[]; bossHp: number }) => BossBattleReward | null;
  /** Simulator: dismiss consequence/strategy screen and return to dashboard. */
  continueAfterConsequence: () => void;
  /**
   * Pay out the one-time "Kingdom Sage" badge + coin bonus. Idempotent:
   * subsequent calls are no-ops once `storyCompletionBonusPaid` is true.
   * Called from the Kingdom Complete screen on mount.
   */
  claimStoryCompletionRewards: () => void;
  /** True once the player has experienced all unique main-story events. */
  isStoryComplete: boolean;
  /** {seen, total} for the dashboard "X / 34 tales heard" pill. */
  storyProgress: { seen: number; total: number };
  /** Phase 3 — set of cameo character IDs the player has met (via swipe speakers). */
  advisorsMet: Set<string>;
  /** Phase 3 — clear the transient lastImpulseEvent after the popup is dismissed. */
  dismissImpulseEvent: () => void;
  // ── Phase 4 — reward + collection actions ────────────────────────────────
  /** Equip an advisor (≤2). If already equipped, no-op. Oldest is dropped if full. */
  equipAdvisor: (advisorId: string) => void;
  /** Unequip an advisor. */
  unequipAdvisor: (advisorId: string) => void;
  /** Equip a cosmetic into its slot. Replaces any item already in the slot. */
  equipCosmetic: (slot: CosmeticSlot, itemId: string) => void;
  /** Unequip the cosmetic in a slot. */
  unequipCosmetic: (slot: CosmeticSlot) => void;
  /** Shift the head of the pending-reward queue (consume after the reveal closes). */
  dismissPendingReward: () => void;
  /**
   * Task #42 — called from the dashboard `useEffect` on mount. If the
   * feature flag is on AND the current ISO-week key differs from
   * `player.lastWeeklyBriefingIsoWeek`, picks the deterministic weekly
   * theme, enqueues a `weeklyBriefing` PendingReward, seeds the active
   * economic condition for swipe bias, stamps `lastWeeklyBriefingIsoWeek`,
   * and fires `weekly.briefing.shown` telemetry. Safe to call on every
   * mount — it no-ops if the week hasn't rolled.
   */
  maybeFireWeeklyBriefing: () => void;
  // v3 Task C — tutorial controller. TutorialScreen reads
  // `state.player.onboardingStep` and calls these to progress.
  advanceTutorialStep: () => void;
  tutorialBuyMarketStall: () => void;
  tutorialClaimAdvisor: () => void;
  completeTutorial: () => void;
  // ── Phase 5 — boss encounters + Coin Catcher mini-game ────────────────────
  /** Begin a boss encounter (new roster). Sets activeBossEncounter and routes to the encounter screen. */
  startBossEncounter: (bossId: BossId) => void;
  /** Mark the boss play phase as started — anchors duration telemetry. Idempotent within an encounter. */
  markBossPlayStarted: () => void;
  /** Finalize a boss encounter — awards XP/coins on win, logs telemetry, returns to the Kingdom Map. */
  completeBossEncounter: (won: boolean, score: number, retreated: boolean) => void;
  /** Bank the Coin Catcher reward and return to the dashboard. */
  completeCoinCatcher: (coinsEarned: number) => void;
  /** Decline the Hustle Cousin invite — no reward, returns to the dashboard. */
  skipCoinCatcher: () => void;
  getXpForNextLevel: (level: number) => number;
  getXpForLevelStart: (level: number) => number;
  getLevelFromXp: (xp: number) => number;
  getLevelName: (level: number) => string;
  getWorldUnlocked: (world: QuestWorld) => boolean;
  getNextQuest: (world?: QuestWorld) => Quest | null;
  getVisibleQuestCount: (world: QuestWorld) => number;
  getBossUnlocked: (bossId: string) => boolean;
  isBossDefeated: (bossId: string) => boolean;
  // ── v3 — Kingdom Upgrade Layer ───────────────────────────────────────────
  /**
   * Purchase the *next* purchasable tier of a building (i.e. owned-tier + 1).
   * No-op if:
   *   • the building ID is unknown,
   *   • the player has already maxed the building (tier 3 owned),
   *   • the player's level is below the next tier's `unlockLevel`,
   *   • the player can't afford the next tier's `cost`.
   * On success: deducts coins, bumps `coinsLifetimeSpent`, records the new
   * owned tier, and fires `building.purchased` telemetry. The caller (the
   * Build screen) decides what to render next (e.g. an upgrade reveal in
   * Task A Step 7).
   *
   * Task #14 — `source` lets us measure the `build.detail_opened` → purchase
   * funnel separately from grid-card purchases. Defaults to `"card"` so old
   * callers don't need to change.
   */
  purchaseBuildingTier: (
    buildingId: BuildingId,
    source?: "card" | "detail_modal",
  ) => void;
  /**
   * Task #17 — clear the transient `lastBuildingPurchase` after the global
   * `KingdomUpgradeReveal` has finished playing. No-op when nothing is
   * pending so it's safe to call from any unmount/dismiss handler.
   */
  dismissBuildingPurchaseReveal: () => void;
  /**
   * Task #34 — clear the transient `kingdomCompletePending` after the
   * one-shot "Your kingdom is at its peak" overlay has finished playing.
   * The persisted `kingdomCompleteCelebrated` flag is already true by the
   * time this is called, so this is purely UI cleanup. No-op when nothing
   * is pending.
   */
  dismissKingdomCompleteReveal: () => void;
  /**
   * Task #38 — New Game+ / Prestige reset. Wipes `ownedBuildings`, `coins`,
   * `coinsLifetimeSpent`, and `firstBuildingPurchasedAt`, then increments
   * `prestigeCount` and appends the next perk in `PRESTIGE_PERK_CYCLE` to
   * `prestigePerks`. Story progress, advisors, cosmetics, XP, level, and
   * the persistent `kingdomCompletedAt` record are preserved. Also resets
   * `kingdomCompleteCelebrated` so the next time the player maxes the
   * kingdom they get the celebration overlay again. No-op when the player
   * hasn't actually crossed the cap yet (`kingdomCompleteCelebrated` is
   * false). Fires `kingdom.prestiged` telemetry.
   */
  beginNewReign: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export const LEVEL_THRESHOLDS = [0, 150, 400, 700, 1000];

const LEVEL_NAMES = [
  "Savings Sprout",
  "Budget Builder",
  "Investment Explorer",
  "Money Master",
  "Finance Legend",
];

export const WORLD_XP_REQUIREMENTS: Record<QuestWorld, number> = {
  "Budget Village": 0,
  "Banking Bay": 150,
  "Investment Island": 300,
  "Business Factory": 500,
  "Investor's Tower": 700,
};

// How many Budget Village quests unlock the boss
export const IMPULSE_MONSTER_QUEST_THRESHOLD = 5;
const IMPULSE_MONSTER_ID = "impulse-monster";

/** Show a strategy-score screen every N turns. */
const STRATEGY_SCORE_INTERVAL = 5;

/** One-time bonus coins awarded on story completion. */
export const STORY_COMPLETION_BONUS_COINS = 250;

function getLevelFromXp(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i + 1;
  }
  return 1;
}

function getXpForLevelStart(level: number): number {
  return LEVEL_THRESHOLDS[level - 1] ?? 0;
}

function getXpForNextLevel(level: number): number {
  return LEVEL_THRESHOLDS[level] ?? LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
}

function getLevelName(level: number): string {
  return LEVEL_NAMES[level - 1] ?? "Finance Legend";
}

function buildFreshState(): GameState {
  return {
    player: buildInitialPlayer(),
    currentScreen: "onboarding",
    activeQuest: null,
    lastQuestResult: null,
    activeEvent: null,
    lastDecision: null,
    lastStrategyScore: null,
    activeSwipeEvent: null,
    activeAllocation: null,
    activeDialogue: null,
    activeBossRounds: null,
    activeBossId: null,
    activeArc: null,
    activeCashflowQuest: null,
    pendingJournal: null,
    delayedQueue: [],
    lastTurnDeltas: null,
    lastTurnDeltasSeq: 0,
    lastImpulseEvent: null,
    pendingRewards: [],
    activeCondition: null,
    nextNewsDueAt: NEWS_SCROLL_INTERVAL_TURNS,
    activeBossEncounter: null,
    nextMiniGameDueAt: COIN_CATCHER_FIRST_INVITE_TURN,
    lastPassiveIncome: null,
    lastBuildingPurchase: null,
    kingdomCompletePending: null,
  };
}

// Build the initial GameState, hydrating the player from localStorage when a
// save exists. Transient UI state (active quest/event, last decision, etc.)
// is intentionally NOT persisted — players resume on the dashboard with a
// clean slate, since mid-screen states can be confusing on a fresh page load.
function buildInitialState(): GameState {
  const saved = loadSave();
  if (!saved) return buildFreshState();
  const { player, cadence } = saved;
  // If the player had completed onboarding (avatar + ageBand picked), drop
  // them on the dashboard. Otherwise resume onboarding so they finish setup.
  const isOnboarded = player.avatar !== null && player.ageBand !== null;
  // v3 Task C — onboarded fresh players whose tutorial wasn't finished (e.g.
  // closed the tab mid-flow) resume in the tutorial; veterans whose
  // onboardingCompleted=true (set by the v5→v6 migration or completeTutorial)
  // go straight to the dashboard.
  const resumeScreen: Screen = !isOnboarded
    ? "onboarding"
    : !player.onboardingCompleted
      ? "tutorial"
      : "dashboard";
  return {
    player,
    currentScreen: resumeScreen,
    activeQuest: null,
    lastQuestResult: null,
    activeEvent: null,
    lastDecision: null,
    lastStrategyScore: null,
    activeSwipeEvent: null,
    activeAllocation: null,
    activeDialogue: null,
    activeBossRounds: null,
    activeBossId: null,
    activeArc: null,
    activeCashflowQuest: null,
    pendingJournal: null,
    delayedQueue: [],
    lastTurnDeltas: null,
    lastTurnDeltasSeq: 0,
    lastImpulseEvent: null,
    pendingRewards: [],
    // Phase 4/5 — cadence values are now persisted (schema v4) so an in-session
    // randomized gap survives a refresh. The persistence layer falls back to
    // the prior deterministic re-arms when the cadence block is missing
    // (legacy v3 saves), so we can trust these values directly here.
    activeCondition: cadence.activeCondition,
    nextNewsDueAt: cadence.nextNewsDueAt,
    activeBossEncounter: null,
    nextMiniGameDueAt: cadence.nextMiniGameDueAt,
    lastPassiveIncome: null,
    lastBuildingPurchase: null,
    kingdomCompletePending: null,
  };
}

// ── Phase 4 — turn-based reward triggers ───────────────────────────────────
// Pure helper: given a freshly-incremented turn number and the current
// player/state, compute any rewards (advisor pack, news scroll) that should
// fire on this turn AND the post-turn updates to player.coins /
// player.advisorsCollected / activeCondition / nextNewsDueAt. Cosmetic
// chests fire on quest milestones (different code path, not here).
function computeTurnRewards(
  prev: GameState,
  newTurn: number,
): {
  pendingRewards: PendingReward[];
  advisorsCollected: string[];
  bonusCoins: number;
  activeCondition: ActiveCondition | null;
  nextNewsDueAt: number;
} {
  const enqueued: PendingReward[] = [];
  let advisorsCollected = prev.player.advisorsCollected;
  let bonusCoins = 0;
  let activeCondition = prev.activeCondition;
  let nextNewsDueAt = prev.nextNewsDueAt;

  // Advisor pack — every 5 turns. Skip turn 0 (which won't reach here anyway
  // since rewards fire on a turn-advance, but defensive) so a brand-new save
  // doesn't immediately earn a pack at turn 0.
  if (newTurn > 0 && newTurn % 5 === 0) {
    const card = pickAdvisorForPack(advisorsCollected);
    const isDup = advisorsCollected.includes(card.id);
    if (isDup) {
      bonusCoins += DUPLICATE_ADVISOR_COIN_VALUE;
    } else {
      advisorsCollected = [...advisorsCollected, card.id];
    }
    enqueued.push({
      kind: "advisorPack",
      advisorId: card.id,
      isDuplicate: isDup,
      ownedCount: advisorsCollected.length,
    });
    trackTelemetry("phase4.advisorPack.awarded", { advisorId: card.id, isDuplicate: isDup });
  }

  // News scroll — every 7 ± 1 turns.
  if (newTurn >= nextNewsDueAt) {
    const cond = pickCondition(activeCondition?.id ?? null);
    const headline = pickHeadline(cond.id, prev.player.ageBand ?? "14-17");
    activeCondition = {
      id: cond.id,
      headline,
      remainingCards: CONDITION_DURATION_CARDS,
    };
    enqueued.push({
      kind: "newsScroll",
      conditionId: cond.id,
      headline,
      biasedCardCount: CONDITION_DURATION_CARDS,
    });
    // Re-arm with ±1 jitter so the cadence isn't perfectly metronomic.
    const jitter = Math.floor(Math.random() * 3) - 1; // -1, 0, +1
    nextNewsDueAt = newTurn + NEWS_SCROLL_INTERVAL_TURNS + jitter;
    trackTelemetry("phase4.newsScroll.fired", { conditionId: cond.id });
  }

  return { pendingRewards: enqueued, advisorsCollected, bonusCoins, activeCondition, nextNewsDueAt };
}

// Pure helper — apply the active economic condition's stat bias to a base
// delta. Returns the bias-augmented delta and the post-decrement
// activeCondition (or null when this card consumed the last bias).
function applyConditionBias(
  baseDelta: StatDelta,
  prev: GameState,
): { delta: StatDelta; nextActiveCondition: ActiveCondition | null } {
  const cur = prev.activeCondition;
  if (!cur || cur.remainingCards <= 0) {
    return { delta: { ...baseDelta }, nextActiveCondition: cur };
  }
  const cond = getCondition(cur.id);
  const out: StatDelta = { ...baseDelta };
  if (cond) {
    for (const m of cond.modifiers) {
      out[m.stat] = (out[m.stat] ?? 0) + m.delta;
    }
  }
  const remaining = cur.remainingCards - 1;
  return { delta: out, nextActiveCondition: remaining > 0 ? { ...cur, remainingCards: remaining } : null };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(buildInitialState);

  // ── Persistence ──────────────────────────────────────────────────────────
  // Save the player profile whenever it changes. We skip the very first run
  // (initial mount) so that a fresh load doesn't immediately rewrite the
  // saved blob with the default state. State persistence is debounced via
  // React's normal batching; a JSON.stringify of the player object is cheap
  // enough that we don't bother with an explicit debounce.
  const isFirstRun = useRef(true);
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    // Persist the player profile alongside the cadence block (schema v4) so
    // the next mini-game / news scroll / active condition survives a refresh
    // with the same in-session randomized gap that the engine rolled.
    saveGame(state.player, {
      nextMiniGameDueAt: state.nextMiniGameDueAt,
      nextNewsDueAt: state.nextNewsDueAt,
      activeCondition: state.activeCondition,
    });
  }, [
    state.player,
    state.nextMiniGameDueAt,
    state.nextNewsDueAt,
    state.activeCondition,
  ]);

  // ── Reset Kingdom ────────────────────────────────────────────────────────
  // Wipes the persisted save and returns to the onboarding screen with a
  // fresh player. The next state-change effect will write the new (default)
  // player back to localStorage so the cleared save and in-memory state
  // stay in sync.
  const resetKingdom = useCallback(() => {
    clearSave();
    // A fresh kingdom shows the one-minute how-to-play guide again.
    try {
      window.localStorage.removeItem(GUIDE_SEEN_KEY);
    } catch {
      /* ignore */
    }
    setState(buildFreshState());
  }, []);

  // Task #26 — Royal Advisor swap. Used from both the onboarding "advisor"
  // step and the Dashboard Settings screen. Emits `advisor.selected` with
  // the source so we can measure whether players ever swap after onboarding.
  const setRoyalAdvisor = useCallback(
    (id: "magnus" | "maeve", source: "onboarding" | "settings") => {
      setState((prev) => {
        // Telemetry rule: onboarding emits on every confirmation (even if the
        // default Magnus was kept) so the onboarding funnel reliably records
        // every new player's advisor choice. Settings only emits on an actual
        // swap to avoid logging no-op taps.
        const changed = prev.player.royalAdvisorId !== id;
        if (source === "onboarding" || changed) {
          trackTelemetry("advisor.selected", { advisorId: id, source });
        }
        if (!changed) return prev;
        return {
          ...prev,
          player: { ...prev.player, royalAdvisorId: id },
        };
      });
    },
    [],
  );

  const completeOnboarding = useCallback((ageBand: AgeBand, avatar: Avatar) => {
    // v3 Task C — fresh players (onboardingCompleted=false) now enter the
    // tutorial state machine instead of dropping straight onto the dashboard.
    // Veterans (migrated v5 saves) have onboardingCompleted=true and so
    // skip the tutorial. The first-time route also fires the opening
    // telemetry event so the funnel starts from "saw the welcome screen".
    setState((prev) => {
      const fresh = !prev.player.onboardingCompleted;
      if (fresh) {
        trackTelemetry("onboarding.step", { step: 0 });
      }
      return {
        ...prev,
        player: {
          ...prev.player,
          ageBand,
          avatar,
          // Revision 15: a new kingdom starts with the character's balanced stats.
          ...(fresh ? { stats: startingStatsFor(avatar.id) } : {}),
          onboardingStep: fresh ? 0 : prev.player.onboardingStep,
        },
        currentScreen: fresh ? "tutorial" : "dashboard",
        activeQuest: null,
      };
    });
  }, []);

  // ── v3 Task C — Tutorial controller actions ──────────────────────────────
  // The TutorialScreen renders a step picked off `player.onboardingStep`;
  // these three helpers are the only legal ways to advance / finish it.
  const advanceTutorialStep = useCallback(() => {
    setState((prev) => {
      const nextStep = prev.player.onboardingStep + 1;
      trackTelemetry("onboarding.step", { step: nextStep });
      return {
        ...prev,
        player: { ...prev.player, onboardingStep: nextStep },
      };
    });
  }, []);

  /**
   * Starter-grant + Market Stall first build. Idempotent w.r.t. the building:
   * if the player already owns Market Stall T1 (e.g. they rewound mid-tutorial)
   * we skip the purchase but still advance the step. The 50-coin gift is only
   * applied when the player currently has <50 coins, so an already-coin-rich
   * veteran replaying onboarding doesn't get free coins.
   */
  const tutorialBuyMarketStall = useCallback(() => {
    setState((prev) => {
      // Hard idempotency guard: if Market Stall is already owned (rapid
      // double-click, replay of step 3, or rehydrate-after-purchase race),
      // do NOT grant coins, do NOT re-emit purchase telemetry, do NOT
      // advance the step. The UI button is also click-once-disabled but
      // this is the economy's source of truth.
      if (prev.player.ownedBuildings.marketStall) {
        return prev;
      }
      const building = KINGDOM_BUILDINGS.find((b) => b.id === "marketStall");
      if (!building) return prev;
      const t1Cost = building.tiers[0].cost;
      let coins = prev.player.coins;
      let coinsLifetimeEarned = prev.player.coinsLifetimeEarned;
      let coinsLifetimeSpent = prev.player.coinsLifetimeSpent;
      const ownedBuildings = { ...prev.player.ownedBuildings };
      if (coins < t1Cost) {
        const grant = t1Cost - coins; // exactly the cost, as the tutorial says
        coins += grant;
        coinsLifetimeEarned += grant;
        trackTelemetry("onboarding.starter_grant", { amount: grant });
        emitCoinAward(grant, "starter");
      }
      coins -= t1Cost;
      coinsLifetimeSpent += t1Cost;
      ownedBuildings.marketStall = 1;
      const firstBuildingPurchasedAt =
        prev.player.firstBuildingPurchasedAt ?? prev.player.turn;
      const nextStep = prev.player.onboardingStep + 1;
      trackTelemetry("onboarding.step", { step: nextStep });
      trackTelemetry("building.purchased", {
        buildingId: "marketStall",
        tier: 1,
        cost: t1Cost,
        firstEverPurchase: Object.keys(prev.player.ownedBuildings).length === 0,
      });
      return {
        ...prev,
        player: {
          ...prev.player,
          coins,
          coinsLifetimeEarned,
          coinsLifetimeSpent,
          ownedBuildings,
          firstBuildingPurchasedAt,
          onboardingStep: nextStep,
        },
        // Task #18 — surface the same transient celebration record the
        // regular `purchaseBuildingTier` reducer sets, so the global
        // KingdomUpgradeReveal host (mounted in App.tsx) plays the overlay
        // for the tutorial's first Market Stall too. Guarded by the
        // ownedBuildings idempotency check above, so a double-tap won't
        // re-fire it.
        lastBuildingPurchase: {
          buildingId: "marketStall",
          tier: 1,
          cost: t1Cost,
          seq: (prev.lastBuildingPurchase?.seq ?? 0) + 1,
          firstEver: Object.keys(prev.player.ownedBuildings).length === 0,
        },
      };
    });
  }, []);

  /**
   * Tutorial advisor-pack step. Pins the awarded card to `compound-carl` via
   * the `forceId` arg on `pickAdvisorForPack`, auto-equips it (player has 0
   * equipped at this point so no FIFO eviction is needed), and pushes a
   * single PendingReward so the existing AdvisorPackReveal overlay plays
   * on the dashboard after `completeTutorial` routes there.
   */
  const tutorialClaimAdvisor = useCallback(() => {
    setState((prev) => {
      const card = pickAdvisorForPack(prev.player.advisorsCollected, Math.random, "compound-carl");
      const owned = prev.player.advisorsCollected.includes(card.id)
        ? prev.player.advisorsCollected
        : [...prev.player.advisorsCollected, card.id];
      const equipped =
        prev.player.equippedAdvisors.length === 0 && !prev.player.equippedAdvisors.includes(card.id)
          ? [card.id]
          : prev.player.equippedAdvisors;
      const reward: PendingReward = {
        kind: "advisorPack",
        advisorId: card.id,
        isDuplicate: false,
        ownedCount: owned.length,
        opened: true,
      };
      const nextStep = prev.player.onboardingStep + 1;
      trackTelemetry("onboarding.step", { step: nextStep });
      return {
        ...prev,
        player: {
          ...prev.player,
          advisorsCollected: owned,
          equippedAdvisors: equipped,
          onboardingStep: nextStep,
        },
        pendingRewards: [...prev.pendingRewards, reward],
      };
    });
  }, []);

  const completeTutorial = useCallback(() => {
    setState((prev) => {
      trackTelemetry("onboarding.completed", { finalStep: prev.player.onboardingStep });
      return {
        ...prev,
        currentScreen: "dashboard",
        player: { ...prev.player, onboardingCompleted: true },
      };
    });
  }, []);

  // ── Switch the player's age band after onboarding ────────────────────────
  // Used by the in-game "Switch Mode" toggle so the user can verify all three
  // bands (Explorer / Builder / Analyst) without restarting. We clear the
  // recent-events buffer and any in-flight event so the next event resolves
  // against the newly-selected band's content pool.
  const setAgeBand = useCallback((ageBand: AgeBand) => {
    setState((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        ageBand,
        recentEventIds: [],
      },
      activeEvent: null,
      activeQuest: null,
    }));
  }, []);

  const navigateTo = useCallback((screen: Screen) => {
    setState((prev) => ({ ...prev, currentScreen: screen }));
  }, []);

  const startQuest = useCallback((quest: Quest) => {
    setState((prev) => ({ ...prev, activeQuest: quest, currentScreen: "quest" }));
  }, []);

  const submitAnswer = useCallback((optionId: string) => {
    setState((prev) => {
      if (!prev.activeQuest) return prev;
      const quest = prev.activeQuest;
      const selectedOption = quest.options.find((o) => o.id === optionId);
      if (!selectedOption) return prev;
      const isCorrect = selectedOption.isCorrect;
      const correctOption = quest.options.find((o) => o.isCorrect);
      trackTelemetry("quest.answered", {
        questId: quest.id,
        chosenOptionId: optionId,
        correctOptionId: correctOption?.id ?? "",
        correct: isCorrect,
        ageBand: prev.player.ageBand,
      });
      // v3 Task B — School T2 boosts quest XP by 25% (perk: questXpBuff).
      // Applied multiplicatively on top of the correctness factor so wrong
      // answers still pay only 10% — the buff doesn't paper over mistakes.
      const xpBuffFrac = getQuestXpBuff(prev.player.ownedBuildings, prev.player.prestigePerks);
      const baseXpGained = isCorrect ? quest.xpReward : Math.floor(quest.xpReward * 0.1);
      const xpGained = Math.round(baseXpGained * (1 + xpBuffFrac));
      const coinsGained = isCorrect ? quest.coinReward : 0;

      const oldLevel = prev.player.level;
      const newXp = prev.player.xp + xpGained;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, coinsGained, "quest");
      const newCoins = award.coins;
      const newLevel = getLevelFromXp(newXp);

      const alreadyCompleted = prev.player.completedQuestIds.includes(quest.id);
      const completedIds = alreadyCompleted
        ? prev.player.completedQuestIds
        : [...prev.player.completedQuestIds, quest.id];

      let newBuildingUnlocked: string | null = null;
      const newBuildings = [...prev.player.unlockedBuildings];
      if (isCorrect && !alreadyCompleted && quest.buildingUnlocked) {
        newBuildingUnlocked = quest.buildingUnlocked;
        newBuildings.push({ name: quest.buildingUnlocked, world: quest.world, unlockedAt: newXp });
      }

      // Phase 4 — quest milestone cosmetic chest. After every COSMETIC_CHEST_QUEST_MILESTONE
      // *new* completed quests in the same world, queue a cosmetic chest reveal.
      // Skips if this submission was a repeat (alreadyCompleted) so chests
      // can't be farmed by re-tapping the same quest.
      let cosmeticsOwned = prev.player.cosmeticsOwned;
      const queuedRewards: PendingReward[] = [];
      if (isCorrect && !alreadyCompleted) {
        const completedInWorld = completedIds.filter((id) => {
          const c = QUEST_CONCEPTS.find((q) => q.id === id);
          return c?.world === quest.world;
        }).length;
        if (completedInWorld > 0 && completedInWorld % COSMETIC_CHEST_QUEST_MILESTONE === 0) {
          const item = pickCosmeticForChest(cosmeticsOwned);
          // Phase 4 — INTENTIONAL EXCEPTION: cosmetic duplicates are NOT
          // converted to coins (unlike duplicate advisors). Cosmetics are
          // purely decorative with zero stat impact, and `pickCosmeticForChest`
          // already weights heavily toward unowned items, so a duplicate
          // pull is rare. We surface the duplicate state in the reveal so
          // the player still understands what happened, but don't offer
          // a coin auto-convert here — the brief's "duplicates auto-convert"
          // line refers specifically to the advisor pack channel.
          const isDup = cosmeticsOwned.includes(item.id);
          if (!isDup) cosmeticsOwned = [...cosmeticsOwned, item.id];
          queuedRewards.push({
            kind: "cosmeticChest",
            itemId: item.id,
            isDuplicate: isDup,
            ownedCount: cosmeticsOwned.length,
          });
          trackTelemetry("phase4.cosmeticChest.awarded", {
            itemId: item.id,
            world: quest.world,
            isDuplicate: isDup,
          });
        }
      }

      return {
        ...prev,
        player: {
          ...prev.player,
          xp: newXp,
          coins: newCoins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          level: newLevel,
          completedQuestIds: completedIds,
          unlockedBuildings: newBuildings,
          cosmeticsOwned,
        },
        pendingRewards: [...prev.pendingRewards, ...queuedRewards],
        currentScreen: "feedback",
        lastQuestResult: {
          quest,
          selectedOptionId: optionId,
          isCorrect,
          xpGained,
          coinsGained,
          oldLevel,
          newLevel,
          newBuildingUnlocked,
        },
      };
    });
  }, []);

  const backToKingdom = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentScreen: "kingdom",
      activeQuest: null,
      lastQuestResult: null,
    }));
  }, []);

  // ── Simulator: start next turn (Phase 1 — swipe-only main loop) ──────────
  // Routing priority:
  //   1. Resume any in-flight swipe card.
  //   2. If story is complete and the bonus hasn't been paid, celebrate.
  //   3. If a mini-arc is in progress, fetch the next arc card on the chosen
  //      branch. If no card matches (arc complete), clear and continue.
  //   4. Otherwise, pull from the swipe pool (standalone + occasional arc entry).
  const startNextTurn = useCallback(() => {
    setState((prev) => {
      if (prev.activeSwipeEvent) {
        return { ...prev, currentScreen: "swipeEvent" };
      }
      if (prev.activeCashflowQuest) {
        return { ...prev, currentScreen: "cashflowQuest" };
      }
      // Use the swipe-pool-aware progress calc so stale non-swipe IDs in
      // legacy saves can't trip completion early (or hide it).
      const storyDone =
        getStoryProgress(prev.player.seenEventIds).isComplete &&
        !prev.player.storyCompletionBonusPaid;
      if (storyDone) {
        return { ...prev, currentScreen: "kingdomComplete" };
      }

      const ageBand = prev.player.ageBand ?? "14-17";
      let raw: SwipeEvent | undefined;
      let arcCleared = false;

      // Post-pilot revision 5: for ages 18–20 the First Paycheck Story (the cash-flow
      // quest) is the next Main Story turn until it has been played, instead of waiting
      // for the First Job arc to come up by chance. One clear path, and every player in
      // this age band meets the improved content.
      if (
        ageBand === QUEST_AGE_BAND &&
        !prev.activeArc &&
        !prev.player.seenEventIds.includes(QUEST_REPLACED_CARD_IDS[0])
      ) {
        trackTelemetry("arc.started", { arcId: QUEST_ARC_ID, variant: QUEST_BUILD });
        return {
          ...prev,
          activeCashflowQuest: startCashflowQuestState(),
          activeEvent: null,
          currentScreen: "cashflowQuest",
        };
      }

      // 1. Continue an in-flight arc if possible.
      if (prev.activeArc) {
        raw = getArcCard(
          prev.activeArc.arcId,
          prev.activeArc.nextStep,
          prev.activeArc.branchKey,
        );
        if (!raw) {
          // Arc terminated mid-flight (no matching branch card authored).
          // Clear the stale arc state in this same transition so it can't
          // leak into the next decision.
          trackTelemetry("arc.abandoned", { arcId: prev.activeArc.arcId });
          arcCleared = true;
        }
      }

      // 2. Otherwise pull from the swipe pool, filtered by building-unlocked
      // card pools so a pool-tagged card can't appear until its owning
      // building tier is built.
      if (!raw) {
        const unlockedPools = getCardPoolUnlocks(prev.player.ownedBuildings);
        raw = pickNextSwipeEvent(
          prev.player.recentEventIds,
          unlockedPools,
          prev.player.seenEventIds,
        );
      }
      if (!raw) return prev;

      // Post-pilot revision — for ages 18–20 the First Job arc is played as the
      // cash-flow quest (pilot version B) instead of the original three swipe cards.
      if (raw.id === QUEST_REPLACED_CARD_IDS[0] && ageBand === QUEST_AGE_BAND) {
        trackTelemetry("arc.started", { arcId: raw.arcId ?? QUEST_ARC_ID, variant: QUEST_BUILD });
        return {
          ...prev,
          activeCashflowQuest: startCashflowQuestState(),
          activeEvent: null,
          activeArc: null,
          currentScreen: "cashflowQuest",
        };
      }

      const swipe = adaptSwipeForAgeBand(raw, ageBand);
      trackTelemetry("card.shown", {
        cardId: swipe.id,
        lifeStage: swipe.lifeStage ?? null,
        arcId: swipe.arcId ?? null,
        arcStep: swipe.arcStep ?? null,
      });
      if (swipe.arcId && swipe.arcStep === 1) {
        trackTelemetry("arc.started", { arcId: swipe.arcId });
      }

      // v3 Task B — passive income tick. Fires every time the engine pulls
      // a new card (turn boundary in the swipe-driven main loop). Awarded
      // BEFORE the card is decided so the breakdown shown on the dashboard
      // reflects the income that just landed. Stat conditions evaluate on
      // the post-decision stats from prev.player — i.e. *last turn's*
      // stats — which is the right anchor (this turn hasn't moved them
      // yet). Players with no perks see a no-op tick.
      // Task #42 — apply the weekly perk boost from the THEME that actually
      // fired this week (persisted as `lastWeeklyBriefingThemeId`), gated on
      // the stored week key still matching the current ISO week. Computing
      // it fresh here without the previous-week context would skip the
      // collision-avoid rotation and could disagree with the reveal +
      // dashboard chip in collision weeks (~1/16). Falls back to no boost
      // when the briefing hasn't fired yet for this week.
      const currentWeekKey = getIsoWeekKey();
      const storedThemeId = prev.player.lastWeeklyBriefingThemeId;
      const weeklyTheme: WeeklyTheme | null =
        WEEKLY_BRIEFING_ENABLED &&
        storedThemeId &&
        prev.player.lastWeeklyBriefingIsoWeek === currentWeekKey
          ? getWeeklyTheme(storedThemeId) ?? null
          : null;
      const weeklyBoost = weeklyTheme
        ? {
            buildingIds: weeklyTheme.amplifiedBuildingIds,
            factor: WEEKLY_PERK_BOOST_FACTOR,
          }
        : null;
      const passive = tickPassiveIncome(prev.player, weeklyBoost);
      if (weeklyTheme && passive.weeklyBoostExtra > 0) {
        trackTelemetry("weekly.briefing.perkBoostApplied", {
          isoWeek: currentWeekKey,
          themeId: weeklyTheme.id,
          factor: WEEKLY_PERK_BOOST_FACTOR,
          boostedBuildingIds: passive.weeklyBoostBuildingIds,
          extraCoins: passive.weeklyBoostExtra,
        });
      }
      let nextPlayer = prev.player;
      if (passive.amount > 0) {
        const award = awardCoins(
          prev.player.coins,
          prev.player.coinsLifetimeEarned,
          passive.amount,
          "passive",
        );
        nextPlayer = {
          ...prev.player,
          coins: award.coins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
        };
        // v3 Task C — `awardCoins` skips the bus for "passive" (so the
        // helper alone can't double-emit when passive ticks happen
        // mid-action). Emit here exactly once with the list of buildings
        // that contributed, so CoinAwardToast can name them (e.g.
        // "+3 🪙 — Market Stall +1") and `coin.award` telemetry fires.
        emitCoinAward(
          passive.amount,
          "passive",
          passive.sources.map((s) => s.buildingId),
        );
      }
      trackTelemetry("passive.income.ticked", {
        amount: passive.amount,
        sources: passive.sources.map((s) => ({ buildingId: s.buildingId, amount: s.amount })),
        turn: prev.player.turn,
        balanceAfter: nextPlayer.coins,
      });

      return {
        ...prev,
        player: nextPlayer,
        activeSwipeEvent: swipe,
        // Clear any leftover legacy event so it can't accidentally re-route.
        activeEvent: null,
        activeArc: arcCleared ? null : prev.activeArc,
        currentScreen: "swipeEvent",
        lastPassiveIncome: passive,
      };
    });
  }, []);

  // ── Simulator: apply a decision ───────────────────────────────────────────
  const submitDecision = useCallback((choiceIndex: number) => {
    setState((prev) => {
      const event = prev.activeEvent;
      if (!event) return prev;
      const choice = event.choices[choiceIndex];
      if (!choice) return prev;

      const before = prev.player.stats;
      // v3 Task B — Temple T1 grants stat floors (mood ≥10). Pass to applyDelta
      // so a brutal swipe can't drag mood below the floor.
      const after = applyDelta(before, choice.delta, getStatFloors(prev.player.ownedBuildings));
      const deltas = describeDelta(before, after);

      const xpGained = event.xpReward;
      const coinsGained = event.coinReward;
      const oldLevel = prev.player.level;
      const newXp = prev.player.xp + xpGained;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, coinsGained, "event");
      const newCoins = award.coins;
      const newLevel = getLevelFromXp(newXp);
      const newTurn = prev.player.turn + 1;

      // Keep the recent-events buffer at most 6 long.
      const recent = [event.id, ...prev.player.recentEventIds].slice(0, 6);
      // Append to lifetime story progress (de-duped). Order doesn't matter
      // for completion math; we only use length and Set membership.
      const seen = prev.player.seenEventIds.includes(event.id)
        ? prev.player.seenEventIds
        : [...prev.player.seenEventIds, event.id];

      const decision: DecisionResult = {
        event,
        choice,
        choiceIndex,
        deltas,
        before,
        after,
        xpGained,
        coinsGained,
        oldLevel,
        newLevel,
        turn: newTurn,
      };

      return {
        ...prev,
        player: {
          ...prev.player,
          xp: newXp,
          coins: newCoins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          level: newLevel,
          stats: after,
          turn: newTurn,
          recentEventIds: recent,
          seenEventIds: seen,
        },
        activeEvent: null,
        lastDecision: decision,
        currentScreen: "consequence",
      };
    });
  }, []);

  // ── Adventure: submit a swipe decision ────────────────────────────────────
  const submitSwipeDecision = useCallback((direction: "left" | "right") => {
    setState((prev) => {
      const event = prev.activeSwipeEvent;
      if (!event) return prev;

      const rawBaseDelta = resolveSwipeOutcome(event, direction);
      const before = prev.player.stats;
      const newTurn = prev.player.turn + 1;

      // Phase 4 — apply the active economic condition's small stat bias to
      // the BASE delta (before merging delayed consequences). Decrements
      // remainingCards; clears the condition when it hits zero.
      const { delta: deltaWithBias, nextActiveCondition: postBiasCondition } =
        applyConditionBias(rawBaseDelta, prev);

      // Phase 4 — apply equipped advisor buffs (capped ≤3% per kind, total
      // re-clamped to the same ceiling). Buffs adjust the per-stat delta as
      // well as XP/coin rewards. Buffed coins/xp are used below.
      const buffed = applyEquippedBuffs(
        deltaWithBias,
        event.xpReward,
        event.coinReward,
        prev.player.equippedAdvisors,
      );
      const baseDelta: StatDelta = buffed.delta;

      // Apply any delayed consequences whose fire-turn matches this turn.
      const firedNow = prev.delayedQueue.filter((d) => d.fireOnTurn === newTurn);
      const stillPending = prev.delayedQueue.filter((d) => d.fireOnTurn !== newTurn);
      let mergedDelta: StatDelta = { ...baseDelta };
      for (const fire of firedNow) {
        for (const [k, v] of Object.entries(fire.delta) as Array<[
          keyof StatDelta,
          number,
        ]>) {
          mergedDelta = { ...mergedDelta, [k]: (mergedDelta[k] ?? 0) + v };
        }
        trackTelemetry("delayed.fired", { message: fire.message });
      }

      const after = applyDelta(before, mergedDelta, getStatFloors(prev.player.ownedBuildings));
      const deltas = describeDelta(before, after);

      // Phase 2 — pick the most-fitting short SFX for this consequence.
      // Priority: rising debt → low thud, gained cash → coin clink,
      // otherwise a soft chime to acknowledge the decision.
      const cashDelta = mergedDelta.cash ?? 0;
      const debtDelta = mergedDelta.debt ?? 0;
      if (debtDelta >= 5) playSfx("thud");
      else if (cashDelta >= 5) playSfx("coin");
      else playSfx("chime");

      const xpGained = buffed.xp;
      const coinsGained = buffed.coin;
      const oldLevel = prev.player.level;
      // (newLevel computed below, after rewardCalc, so it accounts for any
      // duplicate-advisor coin bonus as well as buffed XP.)

      const recent = [event.id, ...prev.player.recentEventIds].slice(0, 6);
      const seen = prev.player.seenEventIds.includes(event.id)
        ? prev.player.seenEventIds
        : [...prev.player.seenEventIds, event.id];

      // Arc bookkeeping ──────────────────────────────────────────────────────
      const chosenBranchKey =
        direction === "left" ? event.leftBranchKey : event.rightBranchKey;
      let nextActiveArc = prev.activeArc;
      if (event.arcId) {
        if (event.arcStep === 1) {
          nextActiveArc = { arcId: event.arcId, nextStep: 2, branchKey: chosenBranchKey };
        } else if (event.arcStep === 2) {
          // Step 2 may itself branch — propagate the player's chosen-side key
          // so step-3 lookup honors authored branching, falling back to the
          // step-1 carry-over only when step 2 didn't declare its own.
          nextActiveArc = {
            arcId: event.arcId,
            nextStep: 3,
            branchKey: chosenBranchKey ?? prev.activeArc?.branchKey,
          };
        } else if (event.arcStep === 3) {
          trackTelemetry("arc.completed", { arcId: event.arcId });
          nextActiveArc = null;
        }
      } else {
        // Standalone card — abandon any half-finished arc silently.
        if (prev.activeArc) {
          trackTelemetry("arc.abandoned", { arcId: prev.activeArc.arcId });
        }
        nextActiveArc = null;
      }
      // Queue any newly-scheduled delayed consequence.
      const delayedSpec = direction === "left" ? event.leftDelayed : event.rightDelayed;
      const newPending = delayedSpec
        ? [
            ...stillPending,
            {
              fireOnTurn: newTurn + Math.max(1, Math.floor(delayedSpec.afterTurns)),
              delta: delayedSpec.delta,
              message: delayedSpec.message,
            },
          ]
        : stillPending;

      const advisorReaction =
        direction === "left" ? event.leftAdvisorReaction : event.rightAdvisorReaction;
      const chosenLabel = direction === "left" ? event.leftLabel : event.rightLabel;

      // Phase 3 — Impulse Monster bookkeeping. Use the BASE delta (pre-delayed
      // merge) so the mascot reacts to *this* turn's choice, not to a stale
      // delayed consequence firing on the same turn.
      const swipeBand = prev.player.ageBand ?? "14-17";
      const impulseDelta = computeImpulseDelta(baseDelta);
      const newImpulseScore = Math.max(
        0,
        Math.min(100, prev.player.impulseScore + impulseDelta),
      );
      let nextImpulseEvent = prev.lastImpulseEvent;
      // v3 Task B — Temple T2 halves (or fully silences) impulse taunts.
      // Suppression rolls per qualifying event so the mascot still
      // occasionally surfaces; the perk lowers FREQUENCY, not severity.
      const suppressionPct = getImpulseSuppressionPercent(prev.player.ownedBuildings);
      const suppressed = suppressionPct > 0 && Math.random() * 100 < suppressionPct;
      if (!suppressed && impulseDelta >= IMPULSE_REACTION_THRESHOLD) {
        const line = pickImpulseLine("taunt", swipeBand);
        nextImpulseEvent = {
          kind: "taunt",
          line,
          seq: (prev.lastImpulseEvent?.seq ?? 0) + 1,
        };
        trackTelemetry("impulse.taunt.shown", {
          line,
          score: newImpulseScore,
          delta: impulseDelta,
          band: swipeBand,
        });
      } else if (!suppressed && impulseDelta <= -IMPULSE_REACTION_THRESHOLD) {
        const line = pickImpulseLine("sulk", swipeBand);
        nextImpulseEvent = {
          kind: "sulk",
          line,
          seq: (prev.lastImpulseEvent?.seq ?? 0) + 1,
        };
        trackTelemetry("impulse.sulk.shown", {
          line,
          score: newImpulseScore,
          delta: impulseDelta,
          band: swipeBand,
        });
      }

      trackTelemetry("choice.made", {
        cardId: event.id,
        direction,
        branchKey: chosenBranchKey ?? null,
        arcId: event.arcId ?? null,
      });

      // Phase 4 — turn-based reward triggers (advisor pack on %5, news on %7±1).
      // Computed BEFORE `decision` so the included newLevel reflects any
      // duplicate-advisor coin bonus as well as buffed XP.
      const rewardCalc = computeTurnRewards(
        { ...prev, activeCondition: postBiasCondition },
        newTurn,
      );
      const newXp = prev.player.xp + xpGained;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, coinsGained + rewardCalc.bonusCoins, "swipe");
      const newCoins = award.coins;
      const newLevel = getLevelFromXp(newXp);

      const decision: DecisionResult = {
        event: {
          id: event.id,
          category: "personal",
          turnType: "personal",
          title: event.cardText.slice(0, 40),
          story: event.cardText,
          icon: event.icon ?? "🃏",
          vibe: "neutral",
          concept: event.shortLesson.slice(0, 50),
          choices: [
            { label: event.leftLabel, delta: event.leftOutcome, consequence: event.shortLesson },
            { label: event.rightLabel, delta: event.rightOutcome, consequence: event.shortLesson },
          ],
          // Phase 1 — no pre-choice educational copy in the swipe pipeline;
          // advisorReaction + consequencePreview carry the teaching beats.
          educational: "",
          realLife: "",
          xpReward: event.xpReward,
          coinReward: event.coinReward,
        },
        choice: {
          label: chosenLabel,
          delta: mergedDelta,
          consequence: event.shortLesson,
        },
        choiceIndex: direction === "left" ? 0 : 1,
        deltas,
        before,
        after,
        xpGained,
        coinsGained,
        oldLevel,
        newLevel,
        turn: newTurn,
        advisorReaction,
        delayedFires: firedNow.map((f) => ({ message: f.message, delta: f.delta })),
      };

      // Phase 2 — capture per-stat deltas for the Ledger panel + KingdomScene
      // pulse channel. Only include stats that actually changed so the Ledger
      // chips and the scene's per-swipe pulse target the right element(s).
      const turnDeltas: Partial<Record<StatKey, number>> = {};
      (Object.keys(after) as StatKey[]).forEach((k) => {
        const d = after[k] - before[k];
        if (d !== 0) turnDeltas[k] = d;
      });
      const haveDeltas = Object.keys(turnDeltas).length > 0;
      // Clear deltas on a net-zero swipe so the Ledger never shows stale
      // chips from a prior turn. The pulse channel still fires (default
      // heartbeat) because the seq counter always bumps below.

      return {
        ...prev,
        player: {
          ...prev.player,
          xp: newXp,
          coins: newCoins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          level: newLevel,
          stats: after,
          turn: newTurn,
          recentEventIds: recent,
          seenEventIds: seen,
          impulseScore: newImpulseScore,
          advisorsCollected: rewardCalc.advisorsCollected,
        },
        activeSwipeEvent: null,
        activeArc: nextActiveArc,
        delayedQueue: newPending,
        lastDecision: decision,
        lastImpulseEvent: nextImpulseEvent,
        pendingRewards: [...prev.pendingRewards, ...rewardCalc.pendingRewards],
        activeCondition: rewardCalc.activeCondition,
        nextNewsDueAt: rewardCalc.nextNewsDueAt,
        // Always bump the seq so the scene re-pulses even when a swipe
        // happens to net zero stat change (rare — still want a beat of
        // visual feedback so every swipe feels alive). On a net-zero
        // turn we explicitly null the deltas so the Ledger doesn't show
        // stale chips from a prior decision.
        lastTurnDeltas: haveDeltas ? turnDeltas : null,
        lastTurnDeltasSeq: prev.lastTurnDeltasSeq + 1,
        currentScreen: "consequence",
      };
    });
  }, []);

  // ── Adventure: submit an allocation challenge result ────────────────────
  const submitAllocation = useCallback((allocation: Record<string, number>) => {
    setState((prev) => {
      const challenge = prev.activeAllocation;
      if (!challenge) return prev;

      const calc = calculateAllocationDeltas(challenge, allocation);
      const before = prev.player.stats;
      const after = applyDelta(before, calc.combinedDeltas, getStatFloors(prev.player.ownedBuildings));
      const deltas = describeDelta(before, after);

      const xpGained = challenge.xpReward;
      const coinsGained = challenge.coinReward;
      const oldLevel = prev.player.level;
      const newXp = prev.player.xp + xpGained;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, coinsGained, "allocation");
      const newCoins = award.coins;
      const newLevel = getLevelFromXp(newXp);

      const decision: DecisionResult = {
        event: {
          id: challenge.id,
          category: "personal",
          turnType: "personal",
          title: challenge.prompt.slice(0, 40),
          story: challenge.prompt,
          icon: "🧮",
          vibe: "neutral",
          concept: challenge.shortLesson.slice(0, 50),
          choices: [],
          educational: challenge.shortLesson,
          realLife: challenge.shortLesson,
          xpReward: challenge.xpReward,
          coinReward: challenge.coinReward,
        },
        choice: {
          label: "Allocation submitted",
          delta: calc.combinedDeltas,
          consequence: challenge.shortLesson,
        },
        choiceIndex: 0,
        deltas,
        before,
        after,
        xpGained,
        coinsGained,
        oldLevel,
        newLevel,
        turn: prev.player.turn,
      };

      return {
        ...prev,
        player: {
          ...prev.player,
          xp: newXp,
          coins: newCoins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          level: newLevel,
          stats: after,
        },
        activeAllocation: null,
        lastDecision: decision,
        currentScreen: "consequence",
      };
    });
  }, []);

  // ── Post-pilot revision: cash-flow quest ────────────────────────────────
  const startCashflowQuest = useCallback(() => {
    setState((prev) => {
      if (prev.activeCashflowQuest) return { ...prev, currentScreen: "cashflowQuest" };
      if (prev.player.ageBand !== QUEST_AGE_BAND) return prev;
      trackTelemetry("arc.started", { arcId: QUEST_ARC_ID, variant: QUEST_BUILD, source: "dashboard" });
      return {
        ...prev,
        activeCashflowQuest: startCashflowQuestState(),
        activeSwipeEvent: null,
        activeEvent: null,
        activeArc: null,
        currentScreen: "cashflowQuest",
      };
    });
  }, []);

  const chooseCashflowQuest = useCallback((choiceId: string) => {
    setState((prev) => {
      const q = prev.activeCashflowQuest;
      if (!q || q.screen !== "decision") return prev;
      let next: TrialState;
      try {
        next = chooseQuest(q, choiceId);
      } catch {
        return prev;
      }
      trackTelemetry("choice.made", { cardId: `quest-${q.stage}`, choiceId, arcId: QUEST_ARC_ID });
      playSfx(next.debt! > (q.debt ?? 0) ? "thud" : "chime");
      // Revision 2: one tap per step. The screen shows what happened above the next card,
      // so the separate "Continue" screen is skipped (the money logic is unchanged).
      if (next.screen === "feedback") next = continueQuest(next);
      return { ...prev, activeCashflowQuest: next };
    });
  }, []);

  const continueCashflowQuest = useCallback(() => {
    setState((prev) => {
      const q = prev.activeCashflowQuest;
      if (!q || q.screen !== "feedback") return prev;
      return { ...prev, activeCashflowQuest: continueQuest(q) };
    });
  }, []);

  // ── Revision 19: Kingdom Journal ─────────────────────────────────────────
  const submitJournal = useCallback((answer: { optionId: string } | { ownWords: string }) => {
    setState((prev) => {
      const prompt = prev.pendingJournal;
      if (!prompt) return prev;
      const result = answerJournalPrompt(prompt, answer);
      if (!result) return prev;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, result.coins, "event");
      trackTelemetry("journal.answered", {
        source: prompt.source,
        ownWords: result.entry.ownWords,
        corrected: result.entry.corrected,
      });
      return {
        ...prev,
        player: {
          ...prev.player,
          coins: award.coins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          journal: [...prev.player.journal, result.entry].slice(-50),
        },
        pendingJournal: null,
      };
    });
  }, []);

  const skipJournal = useCallback(() => {
    setState((prev) => {
      if (prev.pendingJournal) trackTelemetry("journal.skipped", { source: prev.pendingJournal.source });
      return { ...prev, pendingJournal: null, currentScreen: "dashboard" };
    });
  }, []);

  const completeCashflowQuest = useCallback(() => {
    setState((prev) => {
      const q = prev.activeCashflowQuest;
      if (!q || q.stage !== "complete") return prev;
      const delta = questKingdomDelta(q) as StatDelta;
      const before = prev.player.stats;
      const after = applyDelta(before, delta, getStatFloors(prev.player.ownedBuildings));
      const deltas = describeDelta(before, after);
      // Same rewards as the three arc cards it replaces, so progression is unchanged.
      const arcCards = getArcEvents(QUEST_ARC_ID);
      const xpGained = arcCards.reduce((n, c) => n + c.xpReward, 0);
      const coinsGained = arcCards.reduce((n, c) => n + c.coinReward, 0);
      const oldLevel = prev.player.level;
      const newXp = prev.player.xp + xpGained;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, coinsGained, "swipe");
      const newLevel = getLevelFromXp(newXp);
      const { score, max } = questScore(q);
      const lesson = questLesson(q);
      const seen = [
        ...prev.player.seenEventIds,
        ...QUEST_REPLACED_CARD_IDS.filter((id) => !prev.player.seenEventIds.includes(id)),
      ];
      const recent = ([...QUEST_REPLACED_CARD_IDS].reverse() as string[])
        .concat(prev.player.recentEventIds)
        .slice(0, 6);
      trackTelemetry("arc.completed", { arcId: QUEST_ARC_ID, variant: QUEST_BUILD, score });
      const decision: DecisionResult = {
        event: {
          id: "quest-first-job-cashflow",
          category: "personal",
          turnType: "personal",
          title: "First Paycheck Story",
          story: "Your first paycheck, a monthly bill, a surprise repair and getting back on track.",
          icon: "💵",
          vibe: "neutral",
          concept: "Emergency savings",
          choices: [],
          educational: lesson,
          realLife: lesson,
          xpReward: xpGained,
          coinReward: coinsGained,
        },
        choice: {
          label: `Story complete · score ${score}/${max}`,
          delta,
          consequence: lesson,
        },
        choiceIndex: 0,
        deltas,
        before,
        after,
        xpGained,
        coinsGained,
        oldLevel,
        newLevel,
        // Revision 5: the story is a Main Story turn, so it advances the turn count.
        turn: prev.player.turn + 1,
        advisorReaction: lesson,
      };
      return {
        ...prev,
        player: {
          ...prev.player,
          xp: newXp,
          coins: award.coins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          level: newLevel,
          stats: after,
          turn: prev.player.turn + 1,
          seenEventIds: seen,
          recentEventIds: recent,
          // Revision 13: the story's choices move the Impulse Monster too.
          impulseScore: Math.max(0, Math.min(100, prev.player.impulseScore + questImpulseDelta(q))),
        },
        activeCashflowQuest: null,
        // Revision 19: ask what the player learned, right after the consequence screen.
        pendingJournal: questJournalPrompt(q, prev.player.turn + 1),
        lastDecision: decision,
        // Revision 11: the Ledger and kingdom scene show the story's score changes too.
        lastTurnDeltas: (() => {
          const d: Partial<Record<StatKey, number>> = {};
          (Object.keys(after) as StatKey[]).forEach((k) => {
            if (after[k] !== before[k]) d[k] = after[k] - before[k];
          });
          return Object.keys(d).length ? d : null;
        })(),
        lastTurnDeltasSeq: prev.lastTurnDeltasSeq + 1,
        currentScreen: "consequence",
      };
    });
  }, []);

  // ── Adventure: submit a dialogue choice ─────────────────────────────────
  const submitDialogueChoice = useCallback((choiceIndex: number) => {
    setState((prev) => {
      const scene = prev.activeDialogue;
      if (!scene) return prev;
      const choice = scene.choices[choiceIndex];
      if (!choice) return prev;

      const before = prev.player.stats;
      const after = applyDelta(before, choice.statDelta, getStatFloors(prev.player.ownedBuildings));
      const deltas = describeDelta(before, after);

      const xpGained = scene.xpReward ?? 10;
      const coinsGained = scene.coinReward ?? 5;
      const oldLevel = prev.player.level;
      const newXp = prev.player.xp + xpGained;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, coinsGained, "dialogue");
      const newCoins = award.coins;
      const newLevel = getLevelFromXp(newXp);

      const decision: DecisionResult = {
        event: {
          id: scene.id,
          category: "personal",
          turnType: "personal",
          title: scene.lines[0]?.text.slice(0, 40) ?? "Dialogue",
          story: scene.lines.map((l) => l.text).join(" "),
          icon: "💬",
          vibe: "neutral",
          concept: choice.shortLesson ?? "Every conversation teaches something.",
          choices: [],
          educational: choice.shortLesson ?? "",
          realLife: choice.shortLesson ?? "",
          xpReward: xpGained,
          coinReward: coinsGained,
        },
        choice: {
          label: choice.text,
          delta: choice.statDelta,
          consequence: choice.shortLesson ?? "Your choices shape the kingdom.",
        },
        choiceIndex,
        deltas,
        before,
        after,
        xpGained,
        coinsGained,
        oldLevel,
        newLevel,
        turn: prev.player.turn,
      };

      return {
        ...prev,
        player: {
          ...prev.player,
          xp: newXp,
          coins: newCoins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          level: newLevel,
          stats: after,
        },
        activeDialogue: null,
        lastDecision: decision,
        currentScreen: "consequence",
      };
    });
  }, []);

  // ── Adventure: start an allocation challenge ─────────────────────────────
  const startAllocationChallenge = useCallback((challengeId: string) => {
    setState((prev) => {
      const ageBand = prev.player.ageBand ?? "14-17";
      const raw = ALLOCATION_CHALLENGES.find((c) => c.id === challengeId);
      if (!raw) return prev;
      const adapted = adaptAllocationForAgeBand(raw, ageBand);
      return {
        ...prev,
        activeAllocation: adapted,
        currentScreen: "allocationChallenge" as const,
      };
    });
  }, []);

  // ── Adventure: start a dialogue-based boss battle ───────────────────────
  const startBossBattle = useCallback((bossId: string) => {
    setState((prev) => {
      const ageBand = prev.player.ageBand ?? "14-17";
      let rounds: DialogueScene[] = [];
      if (bossId === "impulse-monster") {
        rounds = IMPULSE_MONSTER_ROUNDS.map((r) => adaptDialogueForAgeBand(r, ageBand));
      }
      if (rounds.length === 0) {
        return { ...prev, currentScreen: "kingdom" as const };
      }
      return {
        ...prev,
        activeBossId: bossId,
        activeBossRounds: rounds,
        currentScreen: "bossBattle",
      };
    });
  }, []);

  // ── Adventure: complete a dialogue-based boss battle ────────────────────
  const completeBossBattleDialogue = useCallback((results: { choiceIndices: number[]; bossHp: number }): BossBattleReward | null => {
    const won = results.bossHp <= 0;
    if (!won) return null;

    let reward: BossBattleReward | null = null;
    setState((prev) => {
      const bossId = prev.activeBossId ?? IMPULSE_MONSTER_ID;
      const alreadyDefeated = prev.player.defeatedBosses.includes(bossId);
      if (alreadyDefeated) {
        return { ...prev, currentScreen: "kingdom", activeBossRounds: null, activeBossId: null };
      }

      const rounds = prev.activeBossRounds ?? [];
      let cumulativeStats = { ...prev.player.stats };
      for (let i = 0; i < results.choiceIndices.length; i++) {
        const round = rounds[i];
        if (!round) continue;
        const choice = round.choices[results.choiceIndices[i]];
        if (!choice) continue;
        cumulativeStats = applyDelta(cumulativeStats, choice.statDelta, getStatFloors(prev.player.ownedBuildings));
      }

      const XP_REWARD = 50;
      const COIN_REWARD = 30;
      const BUILDING = "Emergency Shield";

      const oldLevel = prev.player.level;
      const newXp = prev.player.xp + XP_REWARD;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, COIN_REWARD, "boss.impulse");
      const newCoins = award.coins;
      const newLevel = getLevelFromXp(newXp);
      const unlockedInvestmentIsland =
        prev.player.xp < WORLD_XP_REQUIREMENTS["Investment Island"] &&
        newXp >= WORLD_XP_REQUIREMENTS["Investment Island"];

      const alreadyHasBuilding = prev.player.unlockedBuildings.some((b) => b.name === BUILDING);
      const newBuildings = alreadyHasBuilding
        ? prev.player.unlockedBuildings
        : [
            ...prev.player.unlockedBuildings,
            { name: BUILDING, world: "Budget Village" as QuestWorld, unlockedAt: newXp },
          ];

      reward = { xpGained: XP_REWARD, coinsGained: COIN_REWARD, buildingUnlocked: BUILDING, unlockedInvestmentIsland, oldLevel, newLevel };

      return {
        ...prev,
        player: {
          ...prev.player,
          xp: newXp,
          coins: newCoins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          level: newLevel,
          stats: cumulativeStats,
          unlockedBuildings: newBuildings,
          defeatedBosses: [...prev.player.defeatedBosses, bossId],
        },
        activeBossRounds: null,
        activeBossId: null,
        currentScreen: "kingdom",
      };
    });
    return reward;
  }, []);

  // ── Story completion: pay the one-time bonus + badge ─────────────────────
  // Idempotent — gated by `storyCompletionBonusPaid`. The Kingdom Complete
  // screen calls this on mount; if the player navigates back into the
  // screen later (e.g. via dev tools), no double payout happens.
  const claimStoryCompletionRewards = useCallback(() => {
    setState((prev) => {
      if (prev.player.storyCompletionBonusPaid) return prev;
      return {
        ...prev,
        player: {
          ...prev.player,
          ...awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, STORY_COMPLETION_BONUS_COINS, "story.completion"),
          kingdomSageEarned: true,
          storyCompletionBonusPaid: true,
        },
      };
    });
  }, []);

  // ── Simulator: continue after consequence (maybe show strategy score) ─────
  // Routing priority:
  //   1. If the just-finished decision pushed seenEventIds to the full pool
  //      AND no bonus paid yet, jump straight to the Kingdom Complete
  //      celebration. This guarantees the player can't miss the badge / +250
  //      coin reward by tapping "Practice in Quests" before "Replay stories"
  //      from the post-completion dashboard.
  //   2. Else, show the strategy score every Nth turn.
  //   3. Else, return to dashboard.
  const continueAfterConsequence = useCallback(() => {
    setState((prev) => {
      const turn = prev.player.turn;
      // Mirror startNextTurn — completion is measured against the swipe pool
      // so legacy non-swipe IDs in older saves can't bypass or block it.
      const justCompleted =
        getStoryProgress(prev.player.seenEventIds).isComplete &&
        !prev.player.storyCompletionBonusPaid;
      if (justCompleted) {
        return {
          ...prev,
          currentScreen: "kingdomComplete",
          lastDecision: null,
          lastStrategyScore: null,
        };
      }
      // Revision 19: the First Paycheck Story ends with a Kingdom Journal pause.
      if (prev.pendingJournal?.source === "quest") {
        return { ...prev, currentScreen: "journal", lastDecision: null, lastStrategyScore: null };
      }
      const showStrategy =
        turn > 0 && turn % STRATEGY_SCORE_INTERVAL === 0;
      // Phase 5 — Coin Catcher invite cadence. Strategy score takes priority
      // (it only fires every Nth turn so it must not be skipped); mini-game
      // gets deferred to the next consequence by NOT re-rolling here. When
      // mini-game fires alone we DO re-roll up-front so a refresh during the
      // invite can't keep re-firing it.
      const miniGameDue = turn > 0 && turn >= prev.nextMiniGameDueAt;
      if (miniGameDue && !showStrategy) {
        return {
          ...prev,
          currentScreen: "coinCatcher",
          lastDecision: null,
          lastStrategyScore: null,
          nextMiniGameDueAt:
            turn +
            rollNextCoinCatcherGap(getCoinCatcherTurnsOff(prev.player.ownedBuildings)),
        };
      }
      if (showStrategy) {
        const score = computeStrategyScore(prev.player.stats);
        // Revision 19: after the Strategy Review, a Kingdom Journal pause with true lessons
        // from the player's most recent cards (in their age band's wording).
        const band = prev.player.ageBand ?? "18-20";
        const lessons = prev.player.recentEventIds
          .map((id) => getSwipeEventById(id))
          .filter((e): e is SwipeEvent => !!e)
          .map((e) => adaptSwipeForAgeBand(e, band).shortLesson);
        const reviewPrompt = reviewJournalPrompt(lessons, turn);
        return {
          ...prev,
          pendingJournal: reviewPrompt.options.length >= 2 ? reviewPrompt : null,
          lastStrategyScore: score,
          lastDecision: null,
          currentScreen: "strategyScore",
        };
      }
      return {
        ...prev,
        currentScreen: "dashboard",
        lastDecision: null,
        lastStrategyScore: null,
      };
    });
  }, []);

  // Returns the reward details so the screen can display them
  const completeBossBattle = useCallback((won: boolean): BossBattleReward | null => {
    if (!won) {
      // Just navigate back to kingdom (retry handled by screen itself)
      return null;
    }
    let reward: BossBattleReward | null = null;
    setState((prev) => {
      const alreadyDefeated = prev.player.defeatedBosses.includes(IMPULSE_MONSTER_ID);
      if (alreadyDefeated) return { ...prev, currentScreen: "kingdom" };

      const XP_REWARD = 50;
      const COIN_REWARD = 30;
      const BUILDING = "Emergency Shield";

      const oldLevel = prev.player.level;
      const newXp = prev.player.xp + XP_REWARD;
      const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, COIN_REWARD, "boss.impulse");
      const newCoins = award.coins;
      const newLevel = getLevelFromXp(newXp);
      const unlockedInvestmentIsland =
        prev.player.xp < WORLD_XP_REQUIREMENTS["Investment Island"] &&
        newXp >= WORLD_XP_REQUIREMENTS["Investment Island"];

      const alreadyHasBuilding = prev.player.unlockedBuildings.some((b) => b.name === BUILDING);
      const newBuildings = alreadyHasBuilding
        ? prev.player.unlockedBuildings
        : [
            ...prev.player.unlockedBuildings,
            { name: BUILDING, world: "Budget Village" as QuestWorld, unlockedAt: newXp },
          ];

      reward = { xpGained: XP_REWARD, coinsGained: COIN_REWARD, buildingUnlocked: BUILDING, unlockedInvestmentIsland, oldLevel, newLevel };

      return {
        ...prev,
        player: {
          ...prev.player,
          xp: newXp,
          coins: newCoins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
          level: newLevel,
          unlockedBuildings: newBuildings,
          defeatedBosses: [...prev.player.defeatedBosses, IMPULSE_MONSTER_ID],
        },
        currentScreen: "kingdom",
      };
    });
    return reward;
  }, []);

  const getWorldUnlocked = useCallback(
    (world: QuestWorld) => {
      // Investment Island can also be unlocked by defeating the boss
      if (world === "Investment Island") {
        const bossUnlocked = state.player.defeatedBosses.includes(IMPULSE_MONSTER_ID);
        if (bossUnlocked) return true;
      }
      return state.player.xp >= WORLD_XP_REQUIREMENTS[world];
    },
    [state.player.xp, state.player.defeatedBosses]
  );

  const getNextQuest = useCallback(
    (world?: QuestWorld) => {
      const ageBand = state.player.ageBand;
      // All quests come from the age-aware concept pool, resolved to the
      // player's band — every concept has a band-specific scenario, choices,
      // explanation, and rewards. No band means no resolvable quest.
      if (!ageBand) return null;
      const ageAwarePool = getAgeAwareQuestPool(ageBand, world);
      const nextAgeAware = ageAwarePool.find(
        (q) =>
          !state.player.completedQuestIds.includes(q.id) &&
          getWorldUnlocked(q.world)
      );
      return nextAgeAware ?? null;
    },
    [state.player.completedQuestIds, state.player.ageBand, getWorldUnlocked]
  );

  const getVisibleQuestCount = useCallback(
    (world: QuestWorld) => {
      // All quests live in the age-aware QUEST_CONCEPTS pool.
      return QUEST_CONCEPTS.filter(
        (c: { world: QuestWorld }) => c.world === world
      ).length;
    },
    []
  );

  const getBossUnlocked = useCallback(
    (bossId: string) => {
      // v3 Task B — veterans who already defeated a boss never lose access
      // (even if they raze the unlocking building, the badge stays).
      if (state.player.bossesDefeated.includes(bossId)) return true;
      if (state.player.defeatedBosses.includes(bossId)) return true;
      // Building perks unlock bosses out of order (Harbor T3 → FOMO,
      // Workshop T3 → Hydra, Bank T3 → Debt Dragon). Combined OR with the
      // quest-threshold check so either pathway works — quest grinding
      // still unlocks bosses for players who don't build.
      if (bossId !== IMPULSE_MONSTER_ID) {
        const boss = BOSSES.find((b) => b.id === bossId);
        if (boss && getBossUnlockedByBuilding(state.player.ownedBuildings, boss.id)) {
          return true;
        }
      }
      if (bossId === IMPULSE_MONSTER_ID) {
        // Count Budget Village quest concept completions for boss unlock.
        const bvDone = QUEST_CONCEPTS.filter(
          (c) => c.world === "Budget Village" && state.player.completedQuestIds.includes(c.id)
        ).length;
        return bvDone >= IMPULSE_MONSTER_QUEST_THRESHOLD;
      }
      // Phase 5 — new boss roster gating.
      const boss = BOSSES.find((b) => b.id === bossId);
      if (!boss) return false;
      if (boss.id === "inflation-hydra") {
        return state.player.completedQuestIds.length >= INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD;
      }
      const inWorld = QUEST_CONCEPTS.filter(
        (c) => c.world === boss.world && state.player.completedQuestIds.includes(c.id),
      ).length;
      return inWorld >= BOSS_QUEST_THRESHOLD;
    },
    [
      state.player.completedQuestIds,
      state.player.bossesDefeated,
      state.player.defeatedBosses,
      state.player.ownedBuildings,
    ]
  );

  const isBossDefeated = useCallback(
    (bossId: string) => state.player.defeatedBosses.includes(bossId),
    [state.player.defeatedBosses]
  );

  const storyProgress = getStoryProgress(state.player.seenEventIds);

  // Phase 3 — derive cameos met from swipe-event history. Memoized on the
  // identity of seenEventIds so the dashboard doesn't recompute on unrelated
  // re-renders.
  const advisorsMet = useMemo(() => {
    const out = new Set<string>();
    for (const id of state.player.seenEventIds) {
      const ev = SWIPE_EVENTS.find((e) => e.id === id);
      const sp = ev?.speaker;
      if (sp && CAMEO_IDS.has(sp)) out.add(sp);
    }
    return out;
  }, [state.player.seenEventIds]);

  const dismissImpulseEvent = useCallback(() => {
    setState((prev) =>
      prev.lastImpulseEvent ? { ...prev, lastImpulseEvent: null } : prev,
    );
  }, []);

  // ── Phase 4 — equip / unequip / dismiss-reward actions ────────────────────
  // Equipping an advisor when 2 are already equipped drops the OLDEST entry
  // in the equipped list. Cosmetics are one-per-slot. All write through to
  // the persisted player so the choices survive a refresh.
  const equipAdvisor = useCallback((advisorId: string) => {
    setState((prev) => {
      if (!prev.player.advisorsCollected.includes(advisorId)) return prev;
      if (prev.player.equippedAdvisors.includes(advisorId)) return prev;
      let next = [...prev.player.equippedAdvisors, advisorId];
      // v3 Task B — cap derives from Watchtower's extraAdvisorSlot perks
      // (base 2, max 4). Pop oldest entries first so the most recent equip
      // always sticks (Phase 4 contract preserved).
      const cap = getMaxAdvisorSlots(prev.player.ownedBuildings, prev.player.prestigePerks);
      if (next.length > cap) next = next.slice(-cap);
      return { ...prev, player: { ...prev.player, equippedAdvisors: next } };
    });
  }, []);
  const unequipAdvisor = useCallback((advisorId: string) => {
    setState((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        equippedAdvisors: prev.player.equippedAdvisors.filter((id) => id !== advisorId),
      },
    }));
  }, []);
  const equipCosmetic = useCallback((slot: CosmeticSlot, itemId: string) => {
    setState((prev) => {
      if (!prev.player.cosmeticsOwned.includes(itemId)) return prev;
      return {
        ...prev,
        player: {
          ...prev.player,
          equippedCosmetics: { ...prev.player.equippedCosmetics, [slot]: itemId },
        },
      };
    });
  }, []);
  const unequipCosmetic = useCallback((slot: CosmeticSlot) => {
    setState((prev) => {
      const { [slot]: _drop, ...rest } = prev.player.equippedCosmetics;
      void _drop;
      return { ...prev, player: { ...prev.player, equippedCosmetics: rest } };
    });
  }, []);
  const dismissPendingReward = useCallback(() => {
    setState((prev) => {
      if (prev.pendingRewards.length === 0) return prev;
      const head = prev.pendingRewards[0];
      const rest = prev.pendingRewards.slice(1);
      // Task #42 — the weekly briefing's bias is intentionally deferred
      // until its reveal is consumed, so a turn-based newsScroll that was
      // already queued (and already activated its own condition at queue
      // time) can finish playing out without the weekly silently
      // overwriting its bias. The scroll copy and the live bias stay in
      // sync. Once the user dismisses the weekly reveal, we hand the bias
      // baton over to the weekly's condition.
      if (head.kind === "weeklyBriefing") {
        return {
          ...prev,
          pendingRewards: rest,
          activeCondition: {
            id: head.conditionId,
            headline: head.headline,
            remainingCards: head.biasedCardCount,
          },
        };
      }
      return { ...prev, pendingRewards: rest };
    });
  }, []);

  // Task #42 — Weekly Royal Briefing. Fires at most once per ISO week
  // per save. Dashboard calls this from a mount-effect; the inner state
  // update is a no-op when the week hasn't rolled. We also seed the
  // active economic condition here (re-using the same biasing path as
  // the turn-based scroll) so the weekly briefing actually influences
  // gameplay rather than being a cosmetic chip.
  //
  // Task #43 — the synthetic headline can be overridden by an AI-rewritten
  // real-world headline served from /api/weekly-briefing/current. The fetch
  // is gated by WEEKLY_BRIEFING_REAL_WORLD_ENABLED, bounded by a 2.5s
  // timeout, and ANY failure (network/404/parse/schema/themeId-mismatch)
  // falls back silently to the synthetic. Theme, condition, amplifier and
  // perk-boost stay owned by the client — only the headline string is ever
  // touched.
  const weeklyBriefingInFlightRef = useRef<string | null>(null);
  const maybeFireWeeklyBriefing = useCallback(() => {
    if (!WEEKLY_BRIEFING_ENABLED) return;
    const isoWeek = getIsoWeekKey();
    // Idempotency: bail if we've already enqueued for this week OR if a
    // fetch is currently in-flight for this week. Without the ref-guard,
    // a fast dashboard remount could fire the fetch twice before the
    // first one's setState landed.
    if (weeklyBriefingInFlightRef.current === isoWeek) return;
    weeklyBriefingInFlightRef.current = isoWeek;

    const theme: WeeklyTheme = getThemeForIsoWeek(isoWeek);
    const weekLabel = formatIsoWeekLabel(isoWeek);

    const enqueueWith = (headlineByBand: WeeklyTheme["headlinePerBand"], realWorldDomain?: string) => {
      setState((prev) => {
        if (prev.player.lastWeeklyBriefingIsoWeek === isoWeek) return prev;
        const headline = headlineByBand[prev.player.ageBand ?? "14-17"];
        const reward: PendingReward = {
          kind: "weeklyBriefing",
          themeId: theme.id,
          isoWeek,
          conditionId: theme.conditionId,
          headline,
          biasedCardCount: CONDITION_DURATION_CARDS,
          amplifierText: theme.amplifierLabel,
          amplifiedBuildingIds: theme.amplifiedBuildingIds,
          weekLabel,
        };
        trackTelemetry("weekly.briefing.shown", {
          isoWeek,
          themeId: theme.id,
          conditionId: theme.conditionId,
          amplifiedBuildingIds: [...theme.amplifiedBuildingIds],
        });
        if (realWorldDomain) {
          trackTelemetry("weekly.briefing.realWorldShown", {
            isoWeek,
            themeId: theme.id,
            sourceDomain: realWorldDomain,
          });
        }
        return {
          ...prev,
          player: {
            ...prev.player,
            lastWeeklyBriefingIsoWeek: isoWeek,
            // Persist the rotated theme id so per-turn passive boost + the
            // dashboard chip can recover it without re-deriving (and without
            // the previous-week context, which they don't have).
            lastWeeklyBriefingThemeId: theme.id,
          },
          // Bias activation is intentionally DEFERRED to
          // `dismissPendingReward` (when the reveal is consumed). This
          // keeps the weekly briefing strictly additive — any turn-based
          // newsScroll already queued for this dashboard visit still
          // surfaces with its own bias intact, and the weekly's condition
          // takes over only once the player has actually seen the
          // weekly reveal. The themeId + week stamp persisted on player
          // are enough to drive the chip + per-turn passive boost
          // immediately; the swipe-bias seed waits for the reveal.
          pendingRewards: [...prev.pendingRewards, reward],
        };
      });
    };

    // Synchronous synthetic path when the flag is off — no fetch attempt.
    if (!WEEKLY_BRIEFING_REAL_WORLD_ENABLED) {
      enqueueWith(theme.headlinePerBand);
      return;
    }

    // Real-world overlay path. Strictly additive on top of the synthetic
    // briefing: on ANY failure mode we still enqueue with the synthetic
    // headline so the reveal always fires. The fetch is wrapped in a
    // timeout so a slow/down server doesn't block the dashboard.
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      WEEKLY_BRIEFING_REAL_WORLD_FETCH_TIMEOUT_MS,
    );
    fetch(
      `${WEEKLY_BRIEFING_REAL_WORLD_ENDPOINT}?isoWeek=${encodeURIComponent(isoWeek)}`,
      { signal: controller.signal, credentials: "omit" },
    )
      .then(async (res) => {
        if (!res.ok) return null;
        const body = (await res.json()) as unknown;
        if (
          !body ||
          typeof body !== "object" ||
          (body as { themeId?: unknown }).themeId !== theme.id
        ) {
          return null;
        }
        const h = (body as { headlinePerBand?: unknown }).headlinePerBand;
        if (
          !h ||
          typeof h !== "object" ||
          typeof (h as Record<string, unknown>)["10-13"] !== "string" ||
          typeof (h as Record<string, unknown>)["14-17"] !== "string" ||
          typeof (h as Record<string, unknown>)["18-20"] !== "string"
        ) {
          return null;
        }
        const domain = (body as { sourceDomain?: unknown }).sourceDomain;
        if (typeof domain !== "string") return null;
        return {
          headlinePerBand: h as WeeklyTheme["headlinePerBand"],
          sourceDomain: domain,
        };
      })
      .catch(() => null)
      .then((override) => {
        window.clearTimeout(timeoutId);
        if (override) {
          enqueueWith(override.headlinePerBand, override.sourceDomain);
        } else {
          enqueueWith(theme.headlinePerBand);
        }
      });
  }, []);

  // ── Phase 5 — boss encounters + Coin Catcher actions ─────────────────────
  // Track encounter start time outside React state so it survives re-renders
  // without triggering them; reset on every `startBossEncounter`.
  const bossEncounterStartedAtRef = useRef<number>(0);

  const startBossEncounter = useCallback((bossId: BossId) => {
    // NB: `boss.attempted` is logged by BossEncounterScreen when the player
    // actually presses Begin (not here at intro), so retreats from the intro
    // don't pollute funnel metrics. Duration is also anchored on Begin via
    // `markBossPlayStarted`.
    bossEncounterStartedAtRef.current = 0;
    setState((prev) => ({
      ...prev,
      activeBossEncounter: { bossId },
      currentScreen: "bossEncounter" as const,
    }));
  }, []);

  const markBossPlayStarted = useCallback(() => {
    // Only set the first time per encounter so re-entry into play (e.g. a
    // boss-internal restart) doesn't wipe the original start anchor.
    if (bossEncounterStartedAtRef.current === 0) {
      bossEncounterStartedAtRef.current = performance.now();
    }
  }, []);

  const completeBossEncounter = useCallback(
    (won: boolean, score: number, retreated: boolean) => {
      // Snapshot duration from when play actually began. If `markBossPlayStarted`
      // never fired (intro retreat), the anchor is 0 — we only emit duration
      // for terminal events (win/lose), and retreat doesn't emit telemetry.
      const startedAt = bossEncounterStartedAtRef.current;
      const durationMs = startedAt === 0
        ? 0
        : Math.max(0, Math.round(performance.now() - startedAt));
      setState((prev) => {
        const encounter = prev.activeBossEncounter;
        if (!encounter) {
          return { ...prev, currentScreen: "kingdom" as const };
        }
        const boss = getBoss(encounter.bossId);
        if (retreated) {
          return {
            ...prev,
            activeBossEncounter: null,
            currentScreen: "kingdom" as const,
          };
        }
        if (!won) {
          trackTelemetry("boss.lost", { bossId: boss.id, score, durationMs });
          return {
            ...prev,
            activeBossEncounter: null,
            currentScreen: "kingdom" as const,
          };
        }
        const alreadyDefeated = prev.player.bossesDefeated.includes(boss.id);
        trackTelemetry("boss.completed", {
          bossId: boss.id,
          score,
          durationMs,
          firstDefeat: !alreadyDefeated,
        });
        if (alreadyDefeated) {
          return {
            ...prev,
            activeBossEncounter: null,
            currentScreen: "kingdom" as const,
          };
        }
        const newXp = prev.player.xp + boss.rewardXp;
        const award = awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, boss.rewardCoins, "boss");
      const newCoins = award.coins;
        const newLevel = getLevelFromXp(newXp);
        return {
          ...prev,
          player: {
            ...prev.player,
            xp: newXp,
            coins: newCoins,
          coinsLifetimeEarned: award.coinsLifetimeEarned,
            level: newLevel,
            bossesDefeated: [...prev.player.bossesDefeated, boss.id],
            defeatedBosses: prev.player.defeatedBosses.includes(boss.id)
              ? prev.player.defeatedBosses
              : [...prev.player.defeatedBosses, boss.id],
          },
          activeBossEncounter: null,
          currentScreen: "kingdom" as const,
        };
      });
    },
    [],
  );

  const completeCoinCatcher = useCallback((coinsEarned: number) => {
    setState((prev) => {
      const baseEarned = Math.max(0, Math.floor(coinsEarned));
      // v3 Task B — Workshop T2 adds `extraCoinsPerCatcherCoin` per pickup.
      // The mini-game reports `coinsEarned` as total coin VALUE, not coin
      // COUNT. We approximate count by dividing by the design-rule
      // `COIN_CATCHER_COIN_VALUE` (5). Bills can't subtract from the bonus
      // since count is derived from net value — that's an intentional
      // simplification: workshop owners get the buff on net positives only.
      const bonusPerCoin = getCoinCatcherCoinBonus(prev.player.ownedBuildings);
      const approxCount = bonusPerCoin > 0 ? Math.max(0, Math.round(baseEarned / 5)) : 0;
      const bonus = bonusPerCoin * approxCount;
      const total = baseEarned + bonus;
      trackTelemetry("minigame.completed", {
        kind: "coinCatcher",
        coinsEarned: baseEarned,
        workshopBonus: bonus,
      });
      return {
        ...prev,
        player: {
          ...prev.player,
          ...awardCoins(prev.player.coins, prev.player.coinsLifetimeEarned, total, "minigame.coinCatcher"),
        },
        currentScreen: "dashboard" as const,
      };
    });
  }, []);

  const skipCoinCatcher = useCallback(() => {
    trackTelemetry("minigame.skipped", { kind: "coinCatcher" });
    setState((prev) => ({ ...prev, currentScreen: "dashboard" as const }));
  }, []);

  // ── v3 — Kingdom Upgrade Layer: building purchase ─────────────────────────
  // Single funnel-defining action. All gating (affordability, level, max-tier)
  // is re-checked here so a stale UI state (e.g. a screen left open after
  // spending coins elsewhere) can never produce a free or over-leveled
  // purchase. The Build screen mirrors the same checks to disable buttons,
  // but this function is the source of truth.
  const purchaseBuildingTier = useCallback((
    buildingId: BuildingId,
    source: "card" | "detail_modal" = "card",
  ) => {
    setState((prev) => {
      // `getBuilding` throws on unknown ID. Guard so a stale ID from a
      // future-save-format roundtrip can't crash the dispatcher.
      let building;
      try {
        building = getBuilding(buildingId);
      } catch {
        return prev;
      }
      const ownedTier = (prev.player.ownedBuildings[buildingId] ?? 0) as 0 | 1 | 2 | 3;
      const nextTier = nextPurchasableTier(buildingId, ownedTier);
      if (nextTier === null) return prev; // already at T3
      const tierDef = building.tiers[nextTier - 1];
      if (!tierDef) return prev;
      if (prev.player.level < tierDef.unlockLevel) return prev;
      if (prev.player.coins < tierDef.cost) return prev;

      const firstEverPurchase =
        Object.keys(prev.player.ownedBuildings).length === 0;
      const balanceAfter = prev.player.coins - tierDef.cost;
      const lifetimeSpentAfter = prev.player.coinsLifetimeSpent + tierDef.cost;

      trackTelemetry("building.purchased", {
        buildingId: building.id,
        tier: nextTier,
        cost: tierDef.cost,
        balanceAfter,
        coinsLifetimeSpent: lifetimeSpentAfter,
        firstEverPurchase,
        source,
      });

      // Task #34 — detect the moment the kingdom hits all-T3. We check the
      // post-purchase owned map so the *final* purchase that lands the cap
      // is the one that fires the celebration. Gated on the persisted
      // `kingdomCompleteCelebrated` flag so this can only ever fire once
      // across sessions (refresh-safe — the flag is flipped to true in the
      // same setState below). Telemetry is fired by the overlay on mount.
      const ownedAfter = {
        ...prev.player.ownedBuildings,
        [building.id]: nextTier as BuildingTier,
      };
      const allMaxedAfter = KINGDOM_BUILDINGS.every(
        (b) => ownedAfter[b.id] === 3,
      );
      const fireKingdomComplete =
        allMaxedAfter && !prev.player.kingdomCompleteCelebrated;

      return {
        ...prev,
        player: {
          ...prev.player,
          coins: balanceAfter,
          coinsLifetimeSpent: lifetimeSpentAfter,
          ownedBuildings: ownedAfter,
          // v3 Task C — anchor the "time to first build" KPI when this is
          // the player's first-ever building (tutorial path also sets this).
          firstBuildingPurchasedAt: firstEverPurchase
            ? (prev.player.firstBuildingPurchasedAt ?? prev.player.turn)
            : prev.player.firstBuildingPurchasedAt,
          // Task #34 — flip the one-shot flag the instant the celebration
          // is queued so a refresh mid-overlay can't replay it.
          kingdomCompleteCelebrated:
            prev.player.kingdomCompleteCelebrated || fireKingdomComplete,
          // Task #37 — anchor the persistent Sovereign record at the same
          // moment. Set-once: if the field was already populated (e.g. the
          // player crossed the cap, then reset+rebuilt one building, then
          // re-maxed), preserve the original timestamp. `fireKingdomComplete`
          // is true only on the first crossing per save anyway, so this is
          // belt-and-braces.
          kingdomCompletedAt: fireKingdomComplete
            ? (prev.player.kingdomCompletedAt ?? {
                turn: prev.player.turn,
                earnedAt: Date.now(),
              })
            : prev.player.kingdomCompletedAt,
        },
        // Task #17 — surface a transient celebration record so the global
        // KingdomUpgradeReveal host (mounted in App.tsx) can play the same
        // overlay no matter which screen triggered the purchase. `seq`
        // bumps so a repeat purchase with identical tier/cost still fires.
        lastBuildingPurchase: {
          buildingId: building.id,
          tier: nextTier as 1 | 2 | 3,
          cost: tierDef.cost,
          seq: (prev.lastBuildingPurchase?.seq ?? 0) + 1,
          firstEver: firstEverPurchase,
        },
        // Task #34 — queue the kingdom-completion overlay. The host renders
        // it AFTER the per-building reveal dismisses so the two moments
        // chain instead of overlapping.
        kingdomCompletePending: fireKingdomComplete
          ? {
              turn: prev.player.turn,
              coinsLifetimeSpent: lifetimeSpentAfter,
              seq: (prev.kingdomCompletePending?.seq ?? 0) + 1,
            }
          : prev.kingdomCompletePending,
      };
    });
  }, []);

  // ── Task #38 — New Game+ / Prestige reset ───────────────────────────────
  // Wipes the kingdom (ownedBuildings + coin balance + first-build anchor),
  // grants the next perk in the prestige cycle, and re-arms the
  // kingdom-completion celebration so a future max can fire it again. The
  // persistent `kingdomCompletedAt` Sovereign record is intentionally NOT
  // cleared — it's the player's lifetime first-ever record.
  //
  // Guarded on `kingdomCompleteCelebrated`: if the UI somehow surfaces the
  // CTA on a save that hasn't actually crossed the cap (race with a stale
  // state copy, dev tools), this is a no-op so the player can't reset
  // mid-run. The grant + telemetry are inside the same setState so a
  // refresh during the action sees a single atomic step.
  const beginNewReign = useCallback(() => {
    setState((prev) => {
      if (!prev.player.kingdomCompleteCelebrated) return prev;
      const nextCount = prev.player.prestigeCount + 1;
      const granted = nextPrestigePerk(prev.player.prestigeCount);
      const nextPerks = [...prev.player.prestigePerks, granted.id];
      trackTelemetry("kingdom.prestiged", {
        newPrestigeCount: nextCount,
        perkId: granted.id,
        turn: prev.player.turn,
        coinsLifetimeSpent: prev.player.coinsLifetimeSpent,
      });
      return {
        ...prev,
        player: {
          ...prev.player,
          coins: 0,
          coinsLifetimeSpent: 0,
          ownedBuildings: {},
          firstBuildingPurchasedAt: undefined,
          // Re-arm the per-purchase celebration so the next "all-T3" moment
          // gets the overlay again. The Sovereign badge (kingdomCompletedAt)
          // stays — that's a permanent first-time record.
          kingdomCompleteCelebrated: false,
          prestigeCount: nextCount,
          prestigePerks: nextPerks,
        },
        // Clear any in-flight reveals so the player drops cleanly back onto
        // a fresh Build Kingdom screen.
        lastBuildingPurchase: null,
        kingdomCompletePending: null,
      };
    });
  }, []);

  const dismissBuildingPurchaseReveal = useCallback(() => {
    setState((prev) =>
      prev.lastBuildingPurchase ? { ...prev, lastBuildingPurchase: null } : prev,
    );
  }, []);

  // Task #34 — clear the transient kingdom-completion celebration after the
  // overlay finishes. The persisted `kingdomCompleteCelebrated` flag is
  // already true at this point (set inside `purchaseBuildingTier` the
  // moment the celebration was queued), so this is purely UI cleanup.
  const dismissKingdomCompleteReveal = useCallback(() => {
    setState((prev) =>
      prev.kingdomCompletePending ? { ...prev, kingdomCompletePending: null } : prev,
    );
  }, []);

  return (
    <GameContext.Provider
      value={{
        state,
        resetKingdom,
        completeOnboarding,
        setRoyalAdvisor,
        setAgeBand,
        navigateTo,
        startQuest,
        submitAnswer,
        backToKingdom,
        completeBossBattle,
        startNextTurn,
        submitDecision,
        submitSwipeDecision,
        submitAllocation,
        startCashflowQuest,
        chooseCashflowQuest,
        continueCashflowQuest,
        completeCashflowQuest,
        submitJournal,
        skipJournal,
        submitDialogueChoice,
        startAllocationChallenge,
        startBossBattle,
        completeBossBattleDialogue,
        continueAfterConsequence,
        claimStoryCompletionRewards,
        isStoryComplete: storyProgress.isComplete,
        storyProgress: { seen: storyProgress.seen, total: storyProgress.total },
        advisorsMet,
        dismissImpulseEvent,
        equipAdvisor,
        unequipAdvisor,
        equipCosmetic,
        unequipCosmetic,
        dismissPendingReward,
        maybeFireWeeklyBriefing,
        advanceTutorialStep,
        tutorialBuyMarketStall,
        tutorialClaimAdvisor,
        completeTutorial,
        startBossEncounter,
        markBossPlayStarted,
        completeBossEncounter,
        completeCoinCatcher,
        skipCoinCatcher,
        getXpForNextLevel,
        getXpForLevelStart,
        getLevelFromXp,
        getLevelName,
        getWorldUnlocked,
        getNextQuest,
        getVisibleQuestCount,
        getBossUnlocked,
        isBossDefeated,
        purchaseBuildingTier,
        dismissBuildingPurchaseReveal,
        dismissKingdomCompleteReveal,
        beginNewReign,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}

// Avoid unused-import warning when this file is referenced standalone.
export { getAgeBandMeta };
