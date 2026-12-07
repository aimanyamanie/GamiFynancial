/**
 * Character / cameo registry.
 *
 * Phase 3 adds the Royal Advisor (the main narrator) plus 5 recurring cameo
 * NPCs who appear as the `speaker` on swipe cards. Each cameo has a portrait
 * emoji, a short 2-line bio, and a voice tone.
 */
import {
  ROYAL_ADVISOR_ID,
  ROYAL_ADVISORS,
  DEFAULT_ROYAL_ADVISOR_ID,
} from "./royalAdvisor";

export interface GameCharacter {
  id: string;
  name: string;
  emoji: string;
  tone: "playful" | "serious" | "menacing" | "wise" | "tricky" | "warm" | "dry";
  voiceStyle: string;
  /** Two-line bio shown on the cameo chip / character sheet. */
  bio?: string;
  /** True for the 5 recurring cameo NPCs introduced in Phase 3. */
  isCameo?: boolean;
}

const CHARACTERS: GameCharacter[] = [
  // ── Phase 3 — Royal Advisor (main narrator) ───────────────────────────────
  // Name + id are sourced from `royalAdvisor.ts` so swapping the candidate
  // name in one place propagates to every UI surface (chips, popups, dashboard).
  {
    id: ROYAL_ADVISOR_ID,
    // Task #26 — the Royal Advisor character-registry entry is a *fallback*
    // for code paths that don't yet know about the player's chosen advisor.
    // Live surfaces (SwipeDecisionCard speaker chip, ImpulseMonsterPanel
    // header, etc.) prefer the runtime advisor record from ROYAL_ADVISORS.
    name: ROYAL_ADVISORS[DEFAULT_ROYAL_ADVISOR_ID].name,
    emoji: ROYAL_ADVISORS[DEFAULT_ROYAL_ADVISOR_ID].portraitEmoji,
    tone: "warm",
    voiceStyle: "warm, dry, observational; never preachy",
    bio: "Has watched many kingdoms rise and fall. Speaks softly. Sees patterns long before you do.",
  },
  // ── Phase 3 — Cameo NPCs (each appears on ≥4 cards) ───────────────────────
  {
    id: "fomo-friend",
    name: "FOMO Friend",
    emoji: "🤳",
    tone: "playful",
    voiceStyle: "excited, peer-pressure-adjacent, fast",
    bio: "Always doing the thing right now. Means well. Often expensive to hang out with.",
    isCameo: true,
  },
  {
    id: "wise-grandma",
    name: "Wise Grandma",
    emoji: "👵",
    tone: "wise",
    voiceStyle: "patient, plain-spoken, never lectures",
    bio: "Has seen four economies. Keeps a cookie tin of small bills. Asks the question you were avoiding.",
    isCameo: true,
  },
  {
    id: "hustle-cousin",
    name: "Hustle Cousin",
    emoji: "💼",
    tone: "tricky",
    voiceStyle: "scheming optimist; pitches before thinking",
    bio: "Has launched eleven side gigs. Two are still running. The pitch is always 'this one's different'.",
    isCameo: true,
  },
  {
    id: "the-boss",
    name: "The Boss",
    emoji: "🧑‍💼",
    tone: "serious",
    voiceStyle: "direct, terse, fair when pushed",
    bio: "Runs the floor. Pays on time. Notices everything you do — and everything you don't.",
    isCameo: true,
  },
  {
    id: "rival-merchant",
    name: "Rival Merchant",
    emoji: "🛒",
    tone: "dry",
    voiceStyle: "skeptical, deal-savvy, slightly smug",
    bio: "Sells across the square. Reads the market like the weather. Will undercut you on a Tuesday.",
    isCameo: true,
  },

  // ── Existing characters (unchanged) ───────────────────────────────────────
  {
    id: "impulse-monster",
    name: "Impulse Monster",
    emoji: "👾",
    tone: "menacing",
    voiceStyle: "tempting, short sentences",
  },
  {
    id: "debt-dragon",
    name: "Debt Dragon",
    emoji: "🐉",
    tone: "menacing",
    voiceStyle: "slow, warning, inevitable",
  },
  {
    id: "bank-wizard",
    name: "Bank Wizard",
    emoji: "🧙",
    tone: "wise",
    voiceStyle: "calm, helpful, measured",
  },
  {
    id: "market-merchant",
    name: "Market Merchant",
    emoji: "🪙",
    tone: "tricky",
    voiceStyle: "fast-talking, deal-focused",
  },
  {
    id: "inflation-beast",
    name: "Inflation Beast",
    emoji: "🌪️",
    tone: "menacing",
    voiceStyle: "relentless, creeping",
  },
  {
    id: "risk-ranger",
    name: "Risk Ranger",
    emoji: "🎯",
    tone: "serious",
    voiceStyle: "direct, tactical",
  },
  {
    id: "fund-captain",
    name: "Fund Captain",
    emoji: "⚓",
    tone: "wise",
    voiceStyle: "steady, nautical metaphors",
  },
  {
    id: "opportunity-scout",
    name: "Opportunity Scout",
    emoji: "🗺️",
    tone: "playful",
    voiceStyle: "excited, forward-looking",
  },
  {
    id: "cash-flow-kraken",
    name: "Cash Flow Kraken",
    emoji: "🦑",
    tone: "menacing",
    voiceStyle: "chaotic, unpredictable",
  },
  {
    id: "player",
    name: "You",
    emoji: "👤",
    tone: "serious",
    voiceStyle: "player avatar",
  },
];

const characterMap = new Map(CHARACTERS.map((c) => [c.id, c]));

export function getCharacter(id: string): GameCharacter {
  return (
    characterMap.get(id) ?? {
      id,
      name: id,
      emoji: "❓",
      tone: "serious" as const,
      voiceStyle: "unknown",
    }
  );
}

/** All cameo NPCs introduced in Phase 3. Order is the canonical "deck order". */
export const CAMEO_CHARACTERS: readonly GameCharacter[] = CHARACTERS.filter(
  (c) => c.isCameo,
);

/** Total number of cameo NPCs (used by the dashboard "advisors met X/N" chip). */
export const CAMEO_COUNT = CAMEO_CHARACTERS.length;

export { CHARACTERS };
