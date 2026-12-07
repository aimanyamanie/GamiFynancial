/**
 * Task #38 — Prestige (New Game+) perk registry.
 *
 * When the player maxes every building and chooses "Begin a new reign", we
 * reset their owned buildings + coin balance and grant them a permanent
 * prestige perk. The perk persists across reigns (it's a property of the
 * player, not the kingdom they just razed).
 *
 * Three perks cycle in order so a player who repeatedly maxes the kingdom
 * accumulates a mix of effects instead of monotonically stacking the same
 * one. Within each kind the effect stacks (more crowns = more passive coin,
 * more seals = bigger advisor cap up to the hard cap, more circlets = more
 * quest XP).
 *
 * Cycle order is intentional: passive coin first (it makes the next reign
 * tangibly faster), advisor slot second (a structural unlock that pays off
 * over many turns), XP buff third (so the third reign feels distinct from
 * the first two).
 *
 * Adding a perk: extend `PRESTIGE_PERK_CYCLE` and add an aggregator branch
 * in `getPrestigeBonuses`. Saves carry `prestigePerks: PerkId[]` so the
 * ordering on disk is stable even if a future build re-orders the cycle.
 */
export const PRESTIGE_PERK_IDS = [
  "royal-crown",
  "regents-seal",
  "scholars-circlet",
] as const;
export type PrestigePerkId = (typeof PRESTIGE_PERK_IDS)[number];

const KNOWN_PERK_IDS = new Set<string>(PRESTIGE_PERK_IDS);

export interface PrestigePerkDef {
  id: PrestigePerkId;
  /** Short display name. */
  name: string;
  /** Single emoji used on chips and the reign-reset CTA. */
  emoji: string;
  /** One-line summary surfaced on the prestige confirmation modal. */
  summary: string;
}

export const PRESTIGE_PERKS: Record<PrestigePerkId, PrestigePerkDef> = {
  "royal-crown": {
    id: "royal-crown",
    name: "Royal Crown",
    emoji: "👑",
    summary: "+1 🪙 per turn, every reign.",
  },
  "regents-seal": {
    id: "regents-seal",
    name: "Regent's Seal",
    emoji: "🛡️",
    summary: "+1 advisor slot (up to the hard cap).",
  },
  "scholars-circlet": {
    id: "scholars-circlet",
    name: "Scholar's Circlet",
    emoji: "📜",
    summary: "+10% XP from quests.",
  },
};

/** Cycle order — the Nth prestige (1-indexed) earns `PRESTIGE_PERK_CYCLE[(N-1) % len]`. */
export const PRESTIGE_PERK_CYCLE: readonly PrestigePerkId[] = PRESTIGE_PERK_IDS;

/**
 * Perk earned on the *next* prestige reset — i.e. the player currently has
 * `prestigeCount` prior resets, and tapping "Begin a new reign" will grant
 * this perk and bump the count to `prestigeCount + 1`.
 */
export function nextPrestigePerk(prestigeCount: number): PrestigePerkDef {
  const idx = Math.max(0, Math.floor(prestigeCount)) % PRESTIGE_PERK_CYCLE.length;
  return PRESTIGE_PERKS[PRESTIGE_PERK_CYCLE[idx]];
}

export interface PrestigeBonuses {
  /** Flat coins added to the passive-income tick each turn. */
  passiveCoins: number;
  /** Extra equipped-advisor slots on top of the building-derived cap. */
  advisorSlots: number;
  /** Multiplier fraction (e.g. 0.1 for +10%) added on top of building XP buffs. */
  questXpBuffFrac: number;
}

/**
 * Aggregate the per-perk effects for a given list of earned perks. Filters
 * out unknown ids (defensive — a future build may rename or drop a perk
 * and we want old saves to load without crashing).
 */
export function getPrestigeBonuses(perks: readonly string[]): PrestigeBonuses {
  let passiveCoins = 0;
  let advisorSlots = 0;
  let questXpBuffFrac = 0;
  for (const id of perks) {
    if (!KNOWN_PERK_IDS.has(id)) continue;
    switch (id as PrestigePerkId) {
      case "royal-crown":
        passiveCoins += 1;
        break;
      case "regents-seal":
        advisorSlots += 1;
        break;
      case "scholars-circlet":
        questXpBuffFrac += 0.1;
        break;
    }
  }
  return { passiveCoins, advisorSlots, questXpBuffFrac };
}

/** Count earned perks of a given id. */
export function countPerk(
  perks: readonly string[],
  id: PrestigePerkId,
): number {
  let n = 0;
  for (const p of perks) if (p === id) n += 1;
  return n;
}

/** Sanitize a possibly-untrusted list (from persistence) to known perk ids. */
export function sanitizePrestigePerks(
  perks: readonly unknown[],
): PrestigePerkId[] {
  const out: PrestigePerkId[] = [];
  for (const p of perks) {
    if (typeof p === "string" && KNOWN_PERK_IDS.has(p)) {
      out.push(p as PrestigePerkId);
    }
  }
  return out;
}
