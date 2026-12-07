/**
 * Phase 4 — Wardrobe screen.
 *
 * One row per cosmetic slot (flag / banner / badge / castle skin).
 * Each row shows the items the player owns; tapping equips, tapping
 * the equipped item again unequips. Pure visual choice — zero stat impact.
 */
import { useGame } from "../context/GameContext";
import {
  COSMETIC_SLOTS,
  itemsForSlot,
  TOTAL_COSMETICS,
} from "../data/cosmetics";
import { isCosmeticSlotUnlocked } from "../services/buildingPerks";

export function WardrobeScreen() {
  const { state, navigateTo, equipCosmetic, unequipCosmetic } = useGame();
  const owned = new Set(state.player.cosmeticsOwned);
  const equipped = state.player.equippedCosmetics;
  // v3 Task B — Castle Wing tiers gate flag/banner slots. badge/buildingSkin
  // default to unlocked (predate the Kingdom Upgrade Layer).
  const visibleSlots = COSMETIC_SLOTS.filter(({ slot }) =>
    isCosmeticSlotUnlocked(state.player.ownedBuildings, slot),
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-teal-950 to-cyan-950">
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 py-3 sticky top-0 z-10 pt-safe">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button
            onClick={() => navigateTo("dashboard")}
            className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-bold active:opacity-80"
          >
            ← Back
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-white font-black text-sm">Wardrobe</div>
            <div className="text-emerald-300 text-[11px]">
              {owned.size} of {TOTAL_COSMETICS} cosmetics collected
            </div>
          </div>
          <button
            onClick={() => navigateTo("advisorCollection")}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-300/30 text-amber-100 text-xs font-bold active:opacity-80"
          >
            Council Cards →
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4 pb-safe">
        <div className="rounded-xl bg-cyan-500/10 border border-cyan-300/30 p-3 text-cyan-100 text-[11px] leading-relaxed">
          Cosmetics are purely visual — they never change your stats.
          Earn them through quest milestones.
        </div>

        {visibleSlots.length < COSMETIC_SLOTS.length && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-300/30 px-3 py-2 text-amber-100 text-[11px] leading-snug">
            Build the Castle Wing to unlock more cosmetic slots.
          </div>
        )}

        {visibleSlots.map(({ slot, label }) => {
          const items = itemsForSlot(slot);
          const equippedId = equipped[slot];
          const ownedItems = items.filter((i) => owned.has(i.id));
          return (
            <div key={slot} className="rounded-2xl bg-white/5 border border-white/10 p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="text-white text-xs font-black uppercase tracking-wider">
                  {label}
                </div>
                <div className="text-emerald-300 text-[10px]">
                  {ownedItems.length} / {items.length}
                </div>
              </div>
              {ownedItems.length === 0 ? (
                <div className="text-emerald-300/70 text-[11px] italic">
                  No items yet — open a Cosmetic Chest to fill this slot.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {ownedItems.map((item) => {
                    const isEq = equippedId === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          if (isEq) unequipCosmetic(slot);
                          else equipCosmetic(slot, item.id);
                        }}
                        aria-pressed={isEq}
                        className={`rounded-xl p-2 border text-left transition-colors ${
                          isEq
                            ? "bg-emerald-500/25 border-emerald-300/50"
                            : "bg-white/5 border-white/10 active:bg-white/10"
                        }`}
                      >
                        <div className="text-2xl select-none text-center" aria-hidden>
                          {item.emoji}
                        </div>
                        <div className="text-white text-[10px] font-bold text-center truncate mt-0.5">
                          {item.name}
                        </div>
                        {isEq && (
                          <div className="text-emerald-200 text-[9px] uppercase tracking-wider font-black text-center mt-0.5">
                            ★ On
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
