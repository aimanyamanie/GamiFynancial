import type { AgeBand } from "./avatars";
import type { BossId } from "./bosses";

/**
 * Kingdom Upgrade Layer — v3 patch.
 *
 * Coins were previously a meaningless score. This module gives them weight by
 * letting the player BUILD a visible kingdom: 8 buildings × 3 tiers each. Tiers
 * cost increasing coins and gate behind player level (XP).
 *
 * Task A (this file) defines DATA + PERK SHAPES only. Task B wires the perk
 * effects into the engine (passive coin tick, advisor cap, mini-game cadence,
 * etc.). Task C adds the onboarding tutorial that brings new players to first
 * build in ≤90s.
 *
 * Tier monotonicity (cost strictly increasing, unlockLevel non-decreasing per
 * building) is enforced by the content linter — see `services/contentLinter.ts`.
 */

// ---------------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------------

export type BuildingId =
  | "marketStall"
  | "watchtower"
  | "harbor"
  | "school"
  | "workshop"
  | "bank"
  | "temple"
  | "castleWing";

/**
 * Slot in the rendered kingdom scene. One building per slot — the layout is a
 * fixed 8-slot composition (`KingdomScene`) and each building owns exactly one
 * slot so multiple buildings never overlap visually.
 */
export type BuildingSceneSlot =
  | "plaza"
  | "tower"
  | "harbor"
  | "walls"
  | "fields"
  | "gate"
  | "inner"
  | "keep";

/**
 * 1, 2, or 3. We use a numeric literal rather than an enum so tier indexing in
 * UI ("Tier 2 unlocked") and lookups (`tiers[2]`) stay terse.
 */
export type BuildingTier = 1 | 2 | 3;

export const BUILDING_TIERS: readonly BuildingTier[] = [1, 2, 3];

// ---------------------------------------------------------------------------
// Perks — discriminated union
// ---------------------------------------------------------------------------

/**
 * What a tier *does* once purchased. Perks are data here; behaviour is wired in
 * Task B. Authors should never introduce a perk shape that does not have a
 * corresponding wiring location planned — see `.local/tasks/v3-task-b-perks-and-purpose.md`.
 *
 * Each perk kind is intentionally narrow so the engine can match on `kind`
 * with exhaustive switches.
 */
export type BuildingPerk =
  /** Passive coin/turn drip — applied at start-of-turn in Task B. */
  | { kind: "coinPerTurn"; amount: number }
  /**
   * Conditional coin/turn drip — only fires while a stat passes a threshold.
   * Used by Harbor T2 (Investment > 50) and Watchtower T2 fallback when the
   * delayed-consequence-timing variant ships behind a feature flag.
   */
  | {
      kind: "coinPerTurnWhileStatAbove";
      amount: number;
      stat: "investment" | "savings" | "business";
      threshold: number;
    }
  | {
      kind: "coinPerTurnWhileStatBelow";
      amount: number;
      stat: "risk" | "debt";
      threshold: number;
    }
  /** Scales coin/turn by the count of equipped advisors of a given principle. */
  | {
      kind: "coinPerTurnPerAdvisorOfPrinciple";
      amount: number;
      principle: "Save" | "Spend" | "Borrow" | "Invest" | "Earn" | "Protect";
    }
  /** Raises the equipped-advisor cap (default 2). Stackable across tiers. */
  | { kind: "extraAdvisorSlot"; count: number }
  /** Adds a new card pool to the swipe deck — pool IDs defined in Task B. */
  | { kind: "unlockCardPool"; poolId: string }
  /** Unlocks a boss encounter from the world map gate. */
  | { kind: "unlockBoss"; bossId: BossId }
  /** Shortens the Coin Catcher reinvite gap by N turns (8±2 → (8-N)±2). */
  | { kind: "fasterCoinCatcher"; turnsOff: number }
  /** Adds bonus coins per coin captured in the Coin Catcher mini-game. */
  | { kind: "extraCoinsPerCatcherCoin"; amount: number }
  /** Multiplies quest XP rewards by (1 + percent/100). */
  | { kind: "questXpBuff"; percent: number }
  /** Opens the vocabulary glossary side-panel (cosmetic / educational). */
  | { kind: "unlockVocabGlossary" }
  /** Pins mood ≥ floor at start-of-turn. Compounds with other mood adjustments. */
  | { kind: "moodFloor"; floor: number }
  /**
   * Reduces the probability of an Impulse Monster taunt firing.
   * 50 = halves frequency; 100 = silences entirely.
   */
  | { kind: "impulseTauntSuppression"; suppressionPercent: number }
  /** Reveals the turn-count countdown on cards with delayed consequences. */
  | { kind: "showDelayedConsequenceTiming" }
  /** Unlocks a cosmetic slot (Castle Wing T1/T2). */
  | { kind: "cosmeticSlotUnlock"; slot: "flag" | "banner" | "badge" | "buildingSkin" }
  /** Castle Wing T3: turns the "Kingdom Sage" earned title into a displayed title. */
  | { kind: "kingdomSageTitleDisplay" };

// ---------------------------------------------------------------------------
// Building definitions
// ---------------------------------------------------------------------------

export interface BuildingTierDef {
  /** Coins required to purchase this tier. Strictly monotonic per building. */
  cost: number;
  /** Player level required to BUY this tier. Non-decreasing per building. */
  unlockLevel: number;
  /** What this tier does once purchased (1+ effects, applied additively). */
  perks: BuildingPerk[];
  /**
   * One-line preview shown on the Build screen card and detail modal.
   * Authored per age band so wording stays appropriate.
   */
  preview: Record<AgeBand, string>;
}

export interface BuildingDef {
  id: BuildingId;
  /** Display name. Single source of truth — also used for telemetry payloads. */
  name: string;
  /** Single emoji glyph used in cards, scene tile, and reveal overlays. */
  emoji: string;
  sceneSlot: BuildingSceneSlot;
  /** Hook copy shown above the tier list. Age-banded. */
  description: Record<AgeBand, string>;
  /** Tier 1, 2, 3 — exactly three entries, in order. */
  tiers: readonly [BuildingTierDef, BuildingTierDef, BuildingTierDef];
  /**
   * One-sentence "why this matters for your run" strategy nudge. Surfaced on
   * the Build screen card as a labeled tip row (separate from per-tier
   * perk previews). Authored per age band in Magnus's voice. Optional so
   * future buildings can ship without one, but every shipped building must
   * include all 3 bands when present — enforced by the content linter.
   *
   * Authoring rules (also lint-enforced):
   *   • No banned tier words (rule #3).
   *   • No hardcoded advisor names that don't exist in `ADVISOR_CARDS`
   *     (prevents copy referencing nonexistent advisors).
   *   • Name a concrete play pattern — which stat to push, which advisor
   *     principle to equip, or when to build. Not flavor text.
   */
  strategyTip?: Record<AgeBand, string>;
}

const COIN_PER_TURN_1: BuildingPerk = { kind: "coinPerTurn", amount: 1 };
const COIN_PER_TURN_2: BuildingPerk = { kind: "coinPerTurn", amount: 2 };
const COIN_PER_TURN_4: BuildingPerk = { kind: "coinPerTurn", amount: 4 };

export const KINGDOM_BUILDINGS: readonly BuildingDef[] = [
  {
    id: "marketStall",
    name: "Market Stall",
    emoji: "🛒",
    sceneSlot: "plaza",
    description: {
      "10-13": "A little market where coins drift in like leaves on a breeze.",
      "14-17": "Simple stall, simple income. The small numbers add up.",
      "18-20": "Steady cash flow. Modest yield, low variance — the kind of asset a portfolio builds around.",
    },
    strategyTip: {
      "10-13": "Build this first — those little coins add up while you play other things.",
      "14-17": "Build this first. Passive coins fund every other building you'll want.",
      "18-20": "Foundational yield. Buy early; the drip funds the lumpier purchases that come later.",
    },
    tiers: [
      {
        cost: 50,
        unlockLevel: 1,
        perks: [COIN_PER_TURN_1],
        preview: {
          "10-13": "+1 coin every turn.",
          "14-17": "+1 coin/turn passive income.",
          "18-20": "Earns 1 coin every turn.",
        },
      },
      {
        cost: 150,
        unlockLevel: 2,
        perks: [COIN_PER_TURN_2],
        preview: {
          "10-13": "+2 coins every turn.",
          "14-17": "+2 coin/turn passive income.",
          "18-20": "Earns 2 coins every turn.",
        },
      },
      {
        cost: 400,
        unlockLevel: 3,
        perks: [COIN_PER_TURN_4],
        preview: {
          "10-13": "+4 coins every turn.",
          "14-17": "+4 coin/turn passive income.",
          "18-20": "Earns 4 coins every turn.",
        },
      },
    ],
  },
  {
    id: "watchtower",
    name: "Watchtower",
    emoji: "🗼",
    sceneSlot: "tower",
    description: {
      "10-13": "Tall tower. Sharp eyes. Spots trouble before it lands.",
      "14-17": "Lookout perch. Your Council Cards share the view.",
      "18-20": "Improves visibility on risk-tagged decisions and expands your Council Card slots.",
    },
    strategyTip: {
      "10-13": "Worth it once you've collected a few Council Cards you actually want to equip.",
      "14-17": "Hold off until you have three or more Council Cards you'd actually equip — empty slots return nothing.",
      "18-20": "Defer until your Council Card bench has depth; an unfilled slot is wasted capacity.",
    },
    tiers: [
      {
        cost: 75,
        unlockLevel: 1,
        perks: [{ kind: "extraAdvisorSlot", count: 1 }],
        preview: {
          "10-13": "+1 Council Card slot.",
          "14-17": "+1 Council Card slot (equip up to 3).",
          "18-20": "+1 Council Card slot.",
        },
      },
      {
        cost: 200,
        unlockLevel: 3,
        // Primary perk: surface delayed-consequence countdowns. Has a fallback
        // (coin/turn while Risk < 30) gated behind a feature flag in Task B
        // if the UI variant slips. Encoded here as both so the engine can
        // pick.
        perks: [
          { kind: "showDelayedConsequenceTiming" },
          { kind: "coinPerTurnWhileStatBelow", amount: 1, stat: "risk", threshold: 30 },
        ],
        preview: {
          "10-13": "See WHEN slow consequences land.",
          "14-17": "Reveals delayed-consequence timing on risky cards.",
          "18-20": "Shows turn-countdown on delayed consequences; +1 coin/turn while Risk < 30 as a fallback yield.",
        },
      },
      {
        cost: 500,
        unlockLevel: 4,
        perks: [{ kind: "extraAdvisorSlot", count: 1 }],
        preview: {
          "10-13": "+1 more Council Card slot.",
          "14-17": "+1 Council Card slot (equip up to 4).",
          "18-20": "+1 Council Card slot (cap now 4).",
        },
      },
    ],
  },
  {
    id: "harbor",
    name: "Harbor",
    emoji: "⚓",
    sceneSlot: "harbor",
    description: {
      "10-13": "Boats come and go. Some bring treasure, some bring stories.",
      "14-17": "Trade port. Goods in, coins out. Goods out, more coins in.",
      "18-20": "External market access. Investment-linked yield kicks in when capital is deployed.",
    },
    strategyTip: {
      "10-13": "Pairs well with pushing your Investment stat — that's where the bonus coins come from.",
      "14-17": "Push Investment past 50 to unlock the second-tier drip. Otherwise it's just card variety.",
      "18-20": "Capital-deployment play. Keep Investment above 50 to harvest the conditional yield.",
    },
    tiers: [
      {
        cost: 100,
        unlockLevel: 2,
        perks: [{ kind: "unlockCardPool", poolId: "tradeWinds" }],
        preview: {
          "10-13": "Adds new trade adventure cards.",
          "14-17": "Adds the Trade Winds card pool to your deck.",
          "18-20": "Adds the Trade Winds card pool (international-trade scenarios).",
        },
      },
      {
        cost: 250,
        unlockLevel: 3,
        perks: [
          {
            kind: "coinPerTurnWhileStatAbove",
            amount: 3,
            stat: "investment",
            threshold: 50,
          },
        ],
        preview: {
          "10-13": "+3 coins/turn when your Investment is high.",
          "14-17": "+3 coin/turn while Investment > 50.",
          "18-20": "+3 coin/turn while Investment > 50 (capital-deployed yield).",
        },
      },
      {
        cost: 600,
        unlockLevel: 4,
        perks: [{ kind: "unlockBoss", bossId: "fomo-phantom" }],
        preview: {
          "10-13": "Opens Investment Island's boss.",
          "14-17": "Unlocks the FOMO Phantom boss on Investment Island.",
          "18-20": "Unlocks the FOMO Phantom boss (Investment Island gating).",
        },
      },
    ],
  },
  {
    id: "school",
    name: "School",
    emoji: "🏫",
    sceneSlot: "walls",
    description: {
      "10-13": "Tutors and books. You learn quicker, and so do your subjects.",
      "14-17": "Classroom block. Quests pay more once it's open.",
      "18-20": "Knowledge multiplier. Quest XP gains compound; vocabulary surfaces glossary support.",
    },
    strategyTip: {
      "10-13": "Build this before doing lots of quests — you'll earn extra XP from each one.",
      "14-17": "Buy ahead of a quest sprint so the XP bonus applies to every reward you'll earn.",
      "18-20": "Buy ahead of a quest-heavy stretch; the XP multiplier only applies to future rewards.",
    },
    tiers: [
      {
        cost: 100,
        unlockLevel: 2,
        perks: [{ kind: "unlockVocabGlossary" }],
        preview: {
          "10-13": "Opens the word-help panel.",
          "14-17": "Unlocks the vocabulary glossary panel.",
          "18-20": "Unlocks the in-game vocabulary glossary (canonical-term definitions).",
        },
      },
      {
        cost: 250,
        unlockLevel: 3,
        perks: [{ kind: "questXpBuff", percent: 25 }],
        preview: {
          "10-13": "Quests give 25% more XP.",
          "14-17": "+25% XP from quests.",
          "18-20": "+25% XP gain on quest rewards (multiplicative).",
        },
      },
      {
        cost: 600,
        unlockLevel: 4,
        perks: [{ kind: "unlockCardPool", poolId: "studyGroup" }],
        preview: {
          "10-13": "Adds study-group story cards.",
          "14-17": "Adds the Study Group card pool to your deck.",
          "18-20": "Adds the Study Group card pool (peer-learning scenarios).",
        },
      },
    ],
  },
  {
    id: "workshop",
    name: "Workshop",
    emoji: "🔨",
    sceneSlot: "fields",
    description: {
      "10-13": "Hammers and sparks. The workshop crew loves a quick Coin Catcher.",
      "14-17": "Production floor. Mini-games come around faster and pay more.",
      "18-20": "Operational tempo improvement. Coin Catcher cadence shortens; per-coin yield rises.",
    },
    strategyTip: {
      "10-13": "Build this if you like the Coin Catcher mini-game — it shows up more and pays better.",
      "14-17": "Best value if you actually play Coin Catcher. Skip if you usually decline the invite.",
      "18-20": "Mini-game-engagement play. Skippable if you routinely decline Coin Catcher invites.",
    },
    tiers: [
      {
        cost: 125,
        unlockLevel: 2,
        perks: [{ kind: "fasterCoinCatcher", turnsOff: 2 }],
        preview: {
          "10-13": "Coin Catcher arrives sooner.",
          "14-17": "Coin Catcher invites arrive every 6 turns instead of 8.",
          "18-20": "Coin Catcher cadence: 8±2 → 6±2 turns.",
        },
      },
      {
        cost: 300,
        unlockLevel: 3,
        perks: [{ kind: "extraCoinsPerCatcherCoin", amount: 2 }],
        preview: {
          "10-13": "Coin Catcher coins pay double-plus.",
          "14-17": "+2 coins per coin caught in Coin Catcher.",
          "18-20": "+2 coin yield per Coin Catcher pickup.",
        },
      },
      {
        cost: 700,
        unlockLevel: 5,
        perks: [{ kind: "unlockBoss", bossId: "inflation-hydra" }],
        preview: {
          "10-13": "Opens the Business Factory boss.",
          "14-17": "Unlocks the Inflation Hydra boss on Business Factory.",
          "18-20": "Unlocks the Inflation Hydra boss (Business Factory gating).",
        },
      },
    ],
  },
  {
    id: "bank",
    name: "Bank",
    emoji: "🏦",
    sceneSlot: "gate",
    description: {
      "10-13": "Big iron doors. The bank rewards you for keeping savings.",
      "14-17": "Vault and ledger. Pays out per Savings-aligned Council Card you equip.",
      "18-20": "Capital infrastructure. Per-card yield scales with savings-aligned Council Cards.",
    },
    strategyTip: {
      "10-13": "Equip Council Cards about saving — they'll pay you back every turn.",
      "14-17": "Lean into Save-principle Council Cards before buying. Each one you equip pays rent now.",
      "18-20": "Save-principle Council Cards generate yield here; rebalance your equipped slots before purchasing.",
    },
    tiers: [
      {
        cost: 150,
        unlockLevel: 3,
        perks: [{ kind: "coinPerTurnPerAdvisorOfPrinciple", amount: 1, principle: "Save" }],
        preview: {
          "10-13": "+1 coin/turn per Save Council Card equipped.",
          "14-17": "+1 coin/turn for each Save-principle Council Card equipped.",
          "18-20": "+1 coin/turn per equipped Council Card with the Save principle.",
        },
      },
      {
        cost: 350,
        unlockLevel: 4,
        // Substituted: original spec had a "savings decay protection" perk;
        // simplified to a stronger per-advisor drip so Bank stays interesting
        // even without complex stat-decay rules in Task B.
        perks: [{ kind: "coinPerTurnPerAdvisorOfPrinciple", amount: 2, principle: "Save" }],
        preview: {
          "10-13": "+2 coins/turn per Save Council Card (replaces T1).",
          "14-17": "+2 coin/turn for each Save-principle Council Card equipped.",
          "18-20": "+2 coin/turn per equipped Council Card with the Save principle (supersedes T1).",
        },
      },
      {
        cost: 800,
        unlockLevel: 5,
        perks: [{ kind: "unlockBoss", bossId: "debt-dragon" }],
        preview: {
          "10-13": "Opens the Banking Bay boss.",
          "14-17": "Unlocks the Debt Dragon boss in Banking Bay.",
          "18-20": "Unlocks the Debt Dragon boss (Banking Bay gating).",
        },
      },
    ],
  },
  {
    id: "temple",
    name: "Temple",
    emoji: "⛩",
    sceneSlot: "inner",
    description: {
      "10-13": "A quiet place. Your kingdom feels calmer when it's open.",
      "14-17": "Meditation hall. Mood holds steady; impulse pressure eases.",
      "18-20": "Behavioural anchor. Floors mood-band volatility and dampens impulse-event frequency.",
    },
    strategyTip: {
      "10-13": "Build this if the kingdom keeps slipping into a bad Mood, or the impulse monster won't stop talking.",
      "14-17": "Build when you keep dipping low on Mood or eating impulse taunts every other turn.",
      "18-20": "Behavioural-stabilizer play. Highest marginal value when Mood volatility runs high.",
    },
    tiers: [
      {
        cost: 175,
        unlockLevel: 3,
        perks: [{ kind: "moodFloor", floor: 10 }],
        preview: {
          "10-13": "Mood never drops below 10.",
          "14-17": "Mood floor: 10 (mood can't dip below it).",
          "18-20": "Pins Mood ≥ 10 at start-of-turn.",
        },
      },
      {
        cost: 400,
        unlockLevel: 4,
        perks: [{ kind: "impulseTauntSuppression", suppressionPercent: 50 }],
        preview: {
          "10-13": "Impulse monster talks half as often.",
          "14-17": "-50% impulse-taunt frequency.",
          "18-20": "Halves impulse-taunt probability per qualifying turn.",
        },
      },
      {
        cost: 900,
        unlockLevel: 5,
        perks: [{ kind: "unlockCardPool", poolId: "wiseGrandma" }],
        preview: {
          "10-13": "Adds Wise Grandma's wisdom cards.",
          "14-17": "Adds the Wise Grandma card pool to your deck.",
          "18-20": "Adds the Wise Grandma card pool (intergenerational-wisdom scenarios).",
        },
      },
    ],
  },
  {
    id: "castleWing",
    name: "Castle Wing",
    emoji: "🏰",
    sceneSlot: "keep",
    description: {
      "10-13": "A new wing for the castle. Hang your flags. Show off.",
      "14-17": "Royal extension. Unlocks display slots and, eventually, the Kingdom Sage title.",
      "18-20": "Status infrastructure. Cosmetic slots and end-game title gating.",
    },
    strategyTip: {
      "10-13": "Save this for last — it's for showing off, not for winning.",
      "14-17": "Last priority. Pure flex — the slots are cosmetic and don't change stats.",
      "18-20": "Status-only purchase. No stat impact; defer until other yields are saturated.",
    },
    tiers: [
      {
        cost: 250,
        unlockLevel: 4,
        perks: [{ kind: "cosmeticSlotUnlock", slot: "flag" }],
        preview: {
          "10-13": "Unlocks the flag display slot.",
          "14-17": "Unlocks the flag cosmetic slot.",
          "18-20": "Unlocks the flag cosmetic-display slot.",
        },
      },
      {
        cost: 500,
        unlockLevel: 5,
        perks: [{ kind: "cosmeticSlotUnlock", slot: "banner" }],
        preview: {
          "10-13": "Unlocks the banner display slot.",
          "14-17": "Unlocks the banner cosmetic slot.",
          "18-20": "Unlocks the banner cosmetic-display slot.",
        },
      },
      {
        cost: 1000,
        unlockLevel: 6,
        // Display-only — no stat impact. Surfaces an existing earned title.
        perks: [{ kind: "kingdomSageTitleDisplay" }],
        preview: {
          "10-13": "Shows your 'Kingdom Sage' title on the kingdom screen.",
          "14-17": "Displays the Kingdom Sage title once earned. Cosmetic — no stat impact.",
          "18-20": "Shows the Kingdom Sage title in the kingdom screen header. Looks only; no stat effect.",
        },
      },
    ],
  },
] as const;

// ---------------------------------------------------------------------------
// Lookups & helpers
// ---------------------------------------------------------------------------

/** Strict lookup. Throws on unknown ID so missing-data bugs surface loudly. */
export function getBuilding(id: BuildingId): BuildingDef {
  const building = KINGDOM_BUILDINGS.find((b) => b.id === id);
  if (!building) {
    throw new Error(`Unknown building id: ${id}`);
  }
  return building;
}

/**
 * Returns a tier definition for a building. Tier is 1-indexed (1, 2, or 3).
 */
export function getBuildingTier(id: BuildingId, tier: BuildingTier): BuildingTierDef {
  const building = getBuilding(id);
  return building.tiers[tier - 1];
}

/**
 * Highest tier the player can purchase NEXT for a building, given their current
 * ownership level. Returns null when the building is already fully owned
 * (tier 3). Use to drive the Build screen's "Buy" CTA.
 */
export function nextPurchasableTier(
  buildingId: BuildingId,
  ownedTier: 0 | 1 | 2 | 3,
): BuildingTier | null {
  if (ownedTier >= 3) return null;
  return (ownedTier + 1) as BuildingTier;
}

/**
 * Aggregate all active perks across a player's owned buildings. Used by the
 * Task B passive-effects pipeline. Each owned-tier contributes its perks AND
 * the perks of all lower tiers it supersedes (additive — Task B is responsible
 * for stacking semantics per perk kind, e.g. coinPerTurn sums, extraAdvisorSlot
 * sums, suppressionPercent uses max).
 */
export function collectActivePerks(
  owned: Partial<Record<BuildingId, BuildingTier>>,
): BuildingPerk[] {
  const perks: BuildingPerk[] = [];
  for (const building of KINGDOM_BUILDINGS) {
    const tier = owned[building.id];
    if (!tier) continue;
    for (let t = 1; t <= tier; t += 1) {
      perks.push(...building.tiers[t - 1].perks);
    }
  }
  return perks;
}
