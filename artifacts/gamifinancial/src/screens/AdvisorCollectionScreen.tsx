/**
 * Phase 4 — Advisor Collection screen.
 *
 * 12-slot grid showing every advisor card. Owned cards show their portrait
 * and buff flavor; not-yet-owned cards show a silhouette + "Advisor #N of 12".
 * Per design rule #3, no rare/epic/legendary tier words anywhere.
 *
 * Equipping is one tap: tap a card to toggle. Equipping a 3rd advisor
 * unequips the oldest. The Wardrobe screen is reachable from here.
 */
import { useGame } from "../context/GameContext";
import { ADVISOR_CARDS, TOTAL_ADVISORS } from "../data/advisors";
import { getMaxAdvisorSlots } from "../services/buildingPerks";

export function AdvisorCollectionScreen() {
  const { state, navigateTo, equipAdvisor, unequipAdvisor } = useGame();
  const owned = new Set(state.player.advisorsCollected);
  const equipped = new Set(state.player.equippedAdvisors);
  const ageBand = state.player.ageBand ?? "14-17";
  // v3 Task B — equipped-slot cap derives from Watchtower tiers (2 → 4).
  const slotCap = getMaxAdvisorSlots(state.player.ownedBuildings);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950">
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 py-3 sticky top-0 z-10 pt-safe">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button
            onClick={() => navigateTo("dashboard")}
            className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-bold active:opacity-80"
          >
            ← Back
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-white font-black text-sm">Council Cards</div>
            <div className="text-purple-300 text-[11px]">
              {owned.size} of {TOTAL_ADVISORS} • Equipped {equipped.size}/{slotCap}
            </div>
          </div>
          <button
            onClick={() => navigateTo("wardrobe")}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-300/30 text-emerald-100 text-xs font-bold active:opacity-80"
          >
            Wardrobe →
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-3 pb-safe">
        <div className="rounded-xl bg-amber-500/10 border border-amber-300/30 p-3 text-amber-100 text-[11px] leading-relaxed">
          Council Cards give tiny, capped bonuses (≤3%). No combo dominates.
          Duplicates auto-convert to coins.
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {ADVISOR_CARDS.map((a, idx) => {
            const isOwned = owned.has(a.id);
            const isEquipped = equipped.has(a.id);
            return (
              <button
                key={a.id}
                onClick={() => {
                  if (!isOwned) return;
                  if (isEquipped) unequipAdvisor(a.id);
                  else equipAdvisor(a.id);
                }}
                disabled={!isOwned}
                aria-pressed={isEquipped}
                className={`text-left rounded-2xl p-3 border transition-colors ${
                  isOwned
                    ? isEquipped
                      ? "bg-emerald-500/20 border-emerald-300/50"
                      : "bg-white/8 border-white/15 active:bg-white/12"
                    : "bg-black/30 border-white/5 opacity-60"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`text-3xl select-none ${isOwned ? "" : "grayscale opacity-30"}`} aria-hidden>
                    {isOwned ? a.emoji : "❓"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[9px] uppercase tracking-wider font-black text-purple-300">
                      Card #{idx + 1} of {TOTAL_ADVISORS}
                    </div>
                    <div className="text-white text-sm font-black truncate">
                      {isOwned ? a.name : "Locked"}
                    </div>
                  </div>
                </div>
                {isOwned ? (
                  <>
                    <p className="text-purple-100 text-[11px] italic leading-snug line-clamp-2">
                      "{a.principle[ageBand]}"
                    </p>
                    <div className="mt-1 text-[10px] text-emerald-200 leading-snug line-clamp-2">
                      {a.buff.flavor}
                    </div>
                    {isEquipped && (
                      <div className="mt-1.5 text-[9px] uppercase tracking-wider font-black text-emerald-200">
                        ★ Equipped — tap to remove
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-purple-300/70 text-[11px] italic leading-snug">
                    Earn a Card Pack (every 5 turns).
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
