import type { StatKey } from "../data/kingdomStats";
import type { AgeBand } from "../data/avatars";
import type { ActionTone } from "../config/designRules";

export type StatDelta = Partial<Record<StatKey, number>>;

/**
 * Discriminator for the GameEvent union (see ./gameEvent.ts). Every
 * authored event/challenge/scene tags itself with `kind` so engines and
 * screens can switch on a single field. "legacy" is intentionally NOT
 * part of this union — the legacy multiple-choice quiz path uses its own
 * Quest type, not GameEvent.
 */
export type InteractionMode = "swipe" | "allocation" | "dialogue";

/**
 * Phase 1 — Reigns pivot.
 * A SwipeEvent is the unit of the main story loop. Every event is a 2-choice
 * card. Card stacks may be linked into a 3-card mini-arc via arcId/arcStep —
 * branching is encoded by branchKey, where card 1's chosen-side `*BranchKey`
 * is matched against later cards' `requiresBranchKey` so cards 2/3 only
 * appear on the matching branch.
 */
export type LifeStage =
  | "school"
  | "first-job"
  | "college"
  | "side-hustle"
  | "family"
  | "macro"
  | "business";

export interface DelayedConsequence {
  /** Number of turns after the choice before the delta is applied. */
  afterTurns: number;
  /** Stat changes applied when the consequence fires. */
  delta: StatDelta;
  /** Short message shown in the advisor overlay when the delta fires. */
  message: string;
}

export interface SwipeEvent {
  id: string;
  kind: "swipe";
  cardText: string;
  leftLabel: string;
  rightLabel: string;
  leftOutcome: StatDelta;
  rightOutcome: StatDelta;
  /**
   * Post-choice educational takeaway. Phase 1 surfaces this as part of the
   * advisor reaction overlay; pre-choice educational copy is forbidden.
   */
  shortLesson: string;
  xpReward: number;
  coinReward: number;
  icon?: string;

  // ─── Phase 1 additions ────────────────────────────────────────────────
  /** Life-stage tag for taxonomy / pool selection. */
  lifeStage?: LifeStage;
  /**
   * v3 Task B — optional card pool tag. A pool-tagged card is only eligible
   * for selection when the corresponding building perk has unlocked the
   * pool. Cards with no `poolId` are always eligible (the default deck).
   * Pool IDs are author-chosen strings matched against perk
   * `unlockCardPool.poolId`. No content ships with this field yet — see
   * `pickNextSwipeEvent` for the filter logic and the v3 follow-up task
   * for the content backfill.
   */
  poolId?: string;
  /** Mini-arc identifier; cards in the same arc share this id. */
  arcId?: string;
  /** Position in the 3-card arc (1, 2, or 3). */
  arcStep?: 1 | 2 | 3;
  /**
   * Branch-gating. A card with `requiresBranchKey` only becomes eligible
   * when the previous arc card's chosen side carried that key.
   */
  requiresBranchKey?: string;
  /** BranchKey emitted by the LEFT choice (used by the next arc card's gate). */
  leftBranchKey?: string;
  /** BranchKey emitted by the RIGHT choice. */
  rightBranchKey?: string;

  /**
   * Phase 3 — character id of the in-scene cameo speaking the prompt
   * (e.g. "fomo-friend"). The Royal Advisor still delivers every
   * post-swipe `advisorReaction`; `speaker` is the NPC framing the
   * situation on the card itself. Falls back to the Royal Advisor when
   * unset, but acceptance requires every authored card to set it.
   */
  speaker?: string;

  /** 1-line advisor reaction shown for ~1.2s after a LEFT swipe. */
  leftAdvisorReaction?: string;
  /** 1-line advisor reaction shown for ~1.2s after a RIGHT swipe. */
  rightAdvisorReaction?: string;

  /**
   * Task #28 — Maeve voice overrides for the post-swipe reaction overlay.
   * When unset, the overlay falls back to the Magnus line above (so
   * picking Maeve always shows *some* reaction; never voiceless).
   * Authoring goal: every card carries both, so picking Maeve is a real
   * voice change rather than a portrait swap.
   */
  leftAdvisorReactionMaeve?: string;
  rightAdvisorReactionMaeve?: string;
  /** Optional micro-hint shown ON the card under the LEFT label. */
  leftConsequencePreview?: string;
  /** Optional micro-hint shown ON the card under the RIGHT label. */
  rightConsequencePreview?: string;

  /** Delayed payload fired N turns after a LEFT choice. */
  leftDelayed?: DelayedConsequence;
  /** Delayed payload fired N turns after a RIGHT choice. */
  rightDelayed?: DelayedConsequence;

  /**
   * Semantic color tone for the LEFT tap button. Resolved through
   * `ACTION_TONE` in `designRules.ts`; defaults to "neutral" when unset.
   */
  leftTone?: ActionTone;
  /**
   * Semantic color tone for the RIGHT tap button. Resolved through
   * `ACTION_TONE` in `designRules.ts`; defaults to "neutral" when unset.
   */
  rightTone?: ActionTone;

  ageBandOverrides?: Partial<
    Record<
      AgeBand,
      {
        cardText?: string;
        shortLesson?: string;
        leftAdvisorReaction?: string;
        rightAdvisorReaction?: string;
        /** Revision 19 — age-band button labels (plain-language 18–20 cards). */
        leftLabel?: string;
        rightLabel?: string;
      }
    >
  >;
}

export interface Bucket {
  id: string;
  label: string;
  emoji: string;
  statKey: StatKey;
  multiplier: number;
  minThreshold?: number;
  penaltyDelta?: StatDelta;
}

export interface AllocationChallenge {
  id: string;
  kind: "allocation";
  prompt: string;
  budget: number;
  buckets: Bucket[];
  shortLesson: string;
  xpReward: number;
  coinReward: number;
  ageBandOverrides?: Partial<
    Record<
      AgeBand,
      {
        prompt?: string;
        budget?: number;
        buckets?: Bucket[];
        shortLesson?: string;
      }
    >
  >;
}

export interface DialogueLine {
  characterId: string;
  text: string;
}

export interface ReplyChoice {
  text: string;
  statDelta: StatDelta;
  nextLines?: DialogueLine[];
  shortLesson?: string;
  bossHpDelta?: number;
}

export interface DialogueScene {
  id: string;
  kind: "dialogue";
  lines: DialogueLine[];
  choices: ReplyChoice[];
  xpReward?: number;
  coinReward?: number;
  ageBandOverrides?: Partial<
    Record<
      AgeBand,
      {
        lines?: DialogueLine[];
        choices?: ReplyChoice[];
      }
    >
  >;
}

export type InteractionEvent = SwipeEvent | AllocationChallenge | DialogueScene;

export interface BuildingResult {
  bucketId: string;
  status: "thriving" | "stable" | "cracked" | "critical";
}

export interface SwipeDecisionResult {
  event: SwipeEvent;
  direction: "left" | "right";
  statDelta: StatDelta;
  shortLesson: string;
  xpGained: number;
  coinsGained: number;
}

export interface AllocationResult {
  challenge: AllocationChallenge;
  allocation: Record<string, number>;
  statDeltas: StatDelta;
  penalties: StatDelta;
  buildingResults: BuildingResult[];
  shortLesson: string;
  xpGained: number;
  coinsGained: number;
}

export interface DialogueResult {
  scene: DialogueScene;
  choiceIndex: number;
  statDelta: StatDelta;
  shortLesson: string;
  xpGained: number;
  coinsGained: number;
}
