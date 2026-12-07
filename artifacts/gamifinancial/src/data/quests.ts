import type { AgeBand } from "./avatars";
import type { ActionTone } from "../config/designRules";

export type QuestWorld =
  | "Budget Village"
  | "Banking Bay"
  | "Investment Island"
  | "Business Factory"
  | "Investor's Tower";

export interface QuestOption {
  /** Stable ID used for shuffle-safe answer tracking. Format: `<conceptId>-<band>-opt-<a|b|c|d>`. */
  id: string;
  text: string;
  isCorrect: boolean;
  /**
   * Semantic action tone that drives button color (save=emerald, invest=teal,
   * spend/buy=amber, borrow=rose, neutral=white). Tag by financial meaning,
   * not by correctness. Defaults to "neutral" when unset.
   */
  tone?: ActionTone;
}

export interface Quest {
  id: string;
  world: QuestWorld;
  title: string;
  scenario: string;
  options: QuestOption[];
  explanation: string;
  /** Friendlier explanation for ages 10-13. Falls back to explanation if absent. */
  simpleExplanation?: string;
  xpReward: number;
  coinReward: number;
  buildingUnlocked?: string;
  /** Which age bands can see this quest. Default: all bands. */
  ageBands: AgeBand[];
}

// ─── QUESTS (deprecated) ──────────────────────────────────────────────────────
// All legacy quests have been migrated to the age-aware concept format —
// see ./ageAwareConceptsLegacy.ts (LEGACY_QUEST_CONCEPTS) and the merged
// QUEST_CONCEPTS in ./ageContent.ts. This array is intentionally empty;
// types and QUEST_WORLDS metadata below are preserved.
export const QUESTS: Quest[] = [
  /* migrated to ageAwareConceptsLegacy.ts */
];

// ─── World metadata ───────────────────────────────────────────────────────────
export const QUEST_WORLDS = [
  {
    name: "Budget Village" as QuestWorld,
    description: "Master saving, spending, and budgeting basics",
    icon: "🏘️",
    color: "from-green-400 to-emerald-600",
    bgColor: "bg-green-50",
    borderColor: "border-green-300",
    xpRequired: 0,
    questCount: 13,
  },
  {
    name: "Banking Bay" as QuestWorld,
    description: "Learn how banks, accounts, and interest work",
    icon: "🏦",
    color: "from-sky-400 to-blue-600",
    bgColor: "bg-sky-50",
    borderColor: "border-sky-300",
    xpRequired: 150,
    questCount: 8,
  },
  {
    name: "Investment Island" as QuestWorld,
    description: "Discover how money grows over time",
    icon: "🏝️",
    color: "from-blue-400 to-cyan-600",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-300",
    xpRequired: 300,
    questCount: 15,
  },
  {
    name: "Business Factory" as QuestWorld,
    description: "Learn how businesses make and grow money",
    icon: "🏭",
    color: "from-orange-400 to-amber-600",
    bgColor: "bg-orange-50",
    borderColor: "border-orange-300",
    xpRequired: 500,
    questCount: 12,
  },
  {
    name: "Investor's Tower" as QuestWorld,
    description: "Manage portfolios and think like a pro investor",
    icon: "🏛️",
    color: "from-purple-400 to-violet-600",
    bgColor: "bg-purple-50",
    borderColor: "border-purple-300",
    xpRequired: 700,
    questCount: 15,
  },
];
