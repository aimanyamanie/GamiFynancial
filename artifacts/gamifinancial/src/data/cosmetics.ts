/**
 * Phase 4 — Cosmetic Kingdom Chest items.
 *
 * Pure visual customisation. ZERO stat impact. Awarded only via quest
 * milestones (every N quests in a world). Items belong to one of four
 * slots and the Wardrobe screen lets the player equip one item per slot.
 *
 * No tier language anywhere (rule #3). The Collection / Wardrobe just
 * shows "Item #N of 20+" with an emoji and a 1-line description.
 */

export type CosmeticSlot = "flag" | "banner" | "badge" | "buildingSkin";

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  emoji: string;
  description: string;
}

export const COSMETIC_ITEMS: readonly CosmeticItem[] = [
  // ── Flags (fly above the castle in KingdomScene) ────────────────────────
  { id: "flag-azure",      slot: "flag", name: "Azure Crest",     emoji: "🟦", description: "A calm blue flag that suits a steady reign." },
  { id: "flag-sun",        slot: "flag", name: "Sun Standard",    emoji: "🌞", description: "Catches the morning light over the keep." },
  { id: "flag-leaf",       slot: "flag", name: "Leaf Banner",     emoji: "🍃", description: "Quietly green. Quietly proud." },
  { id: "flag-comet",      slot: "flag", name: "Comet Streamer",  emoji: "☄️", description: "A long-tailed flag for ambitious days." },
  { id: "flag-wave",       slot: "flag", name: "Tidewater Flag",  emoji: "🌊", description: "Ripples even when there's no wind." },

  // ── Banners (drape across the dashboard frame) ──────────────────────────
  { id: "banner-festival", slot: "banner", name: "Festival Banner", emoji: "🎏", description: "A row of cheerful pennants." },
  { id: "banner-laurel",   slot: "banner", name: "Laurel Garland",  emoji: "🌿", description: "Quiet honor. No fanfare needed." },
  { id: "banner-stars",    slot: "banner", name: "Starry Bunting",  emoji: "✨", description: "Twinkles across the kingdom skyline." },
  { id: "banner-flame",    slot: "banner", name: "Ember Drape",     emoji: "🔥", description: "A warm, glowing orange swag." },
  { id: "banner-moon",     slot: "banner", name: "Moonlit Drape",   emoji: "🌙", description: "Silvery and soft for evening reigns." },

  // ── Badges (small chip near the player's name) ──────────────────────────
  { id: "badge-helm",      slot: "badge", name: "Helm Insignia",   emoji: "⚔️", description: "Marks a leader of the realm." },
  { id: "badge-coin",      slot: "badge", name: "Coin Sigil",      emoji: "🪙", description: "Worn by the careful counter." },
  { id: "badge-book",      slot: "badge", name: "Ledger Crest",    emoji: "📘", description: "For those who keep the records." },
  { id: "badge-anchor",    slot: "badge", name: "Anchor Crest",    emoji: "⚓", description: "Steady when the tides shift." },
  { id: "badge-sprout",    slot: "badge", name: "Sprout Pin",      emoji: "🌱", description: "A small green start, worn proudly." },

  // ── Building skins (re-paints the marquee castle) ───────────────────────
  { id: "skin-stone",      slot: "buildingSkin", name: "Stonework Skin",   emoji: "🏰", description: "Classic grey castle masonry." },
  { id: "skin-rose",       slot: "buildingSkin", name: "Rose Quartz Skin", emoji: "🪷", description: "A soft pink sheen across the walls." },
  { id: "skin-emerald",    slot: "buildingSkin", name: "Emerald Roof",     emoji: "🟩", description: "Green-tiled roofing for the keep." },
  { id: "skin-ironwood",   slot: "buildingSkin", name: "Ironwood Skin",    emoji: "🪵", description: "Dark timbered walls and shutters." },
  { id: "skin-pearl",      slot: "buildingSkin", name: "Pearl Skin",       emoji: "🐚", description: "An iridescent shimmer in daylight." },
  { id: "skin-coral",      slot: "buildingSkin", name: "Coral Skin",       emoji: "🪸", description: "Warm coral red along the parapets." },
] as const;

export const TOTAL_COSMETICS = COSMETIC_ITEMS.length;

const cosmeticMap = new Map(COSMETIC_ITEMS.map((c) => [c.id, c]));

export function getCosmetic(id: string): CosmeticItem | undefined {
  return cosmeticMap.get(id);
}

export const COSMETIC_SLOTS: readonly { slot: CosmeticSlot; label: string }[] = [
  { slot: "flag", label: "Flag" },
  { slot: "banner", label: "Banner" },
  { slot: "badge", label: "Badge" },
  { slot: "buildingSkin", label: "Castle Skin" },
] as const;

export function itemsForSlot(slot: CosmeticSlot): CosmeticItem[] {
  return COSMETIC_ITEMS.filter((c) => c.slot === slot);
}

/**
 * Pick a cosmetic to award from a chest. Prefers an unowned item; if the
 * player owns everything, returns one uniformly so the chest still feels
 * non-empty. Duplicates are silently allowed (cosmetics don't auto-convert
 * — they just stay collected).
 */
export function pickCosmeticForChest(
  ownedIds: readonly string[],
  rng: () => number = Math.random,
): CosmeticItem {
  const owned = new Set(ownedIds);
  const remaining = COSMETIC_ITEMS.filter((c) => !owned.has(c.id));
  const pool = remaining.length > 0 ? remaining : COSMETIC_ITEMS;
  const idx = Math.floor(rng() * pool.length);
  return pool[idx] ?? pool[0];
}

/** Quests-per-world milestone that triggers a chest. */
export const COSMETIC_CHEST_QUEST_MILESTONE = 5;
