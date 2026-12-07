import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { prefersReducedMotion } from "../services/userPreferences";
import { subscribeCoinAward, type CoinAwardSource, type CoinAwardEventDetail } from "../services/coinAwards";
import { getBuilding } from "../data/kingdomBuildings";

const VISIBLE_MS = 1500;
const REDUCED_MS = 200;

function friendlyLabel(source: CoinAwardSource, buildingIds?: readonly string[]): string {
  switch (source) {
    case "swipe": return "swipe";
    case "quest": return "quest";
    case "event": return "event";
    case "allocation": return "allocation";
    case "dialogue": return "dialogue";
    case "boss":
    case "boss.impulse":
      return "boss";
    case "minigame.coinCatcher": return "Coin Catcher";
    case "story.completion": return "story complete";
    case "advisor.duplicate": return "duplicate Council Card";
    case "starter": return "royal starter gift";
    case "building.refund": return "building refund";
    case "passive": {
      if (buildingIds && buildingIds.length > 0) {
        const names = buildingIds
          .map((id) => getBuilding(id as import("../data/kingdomBuildings").BuildingId)?.name ?? id)
          .filter(Boolean)
          .slice(0, 2);
        if (names.length > 0) {
          return names.length === 1 ? names[0] : `${names[0]} +${buildingIds.length - 1}`;
        }
      }
      return "passive income";
    }
  }
}

/**
 * v3 Task C — floating "+N 🪙 (source)" tooltip rendered whenever
 * `awardCoins` mutates the balance. Mounted globally so every screen
 * displays the same toast without each screen owning its own.
 *
 * The component watches `state.lastCoinAward.seq`; when it ticks, the toast
 * fades in for ≤1.5s (≤200ms under reduced motion) and then dismisses
 * itself. Multiple rapid awards replace the previous toast.
 */
export function CoinAwardToast() {
  const [evt, setEvt] = useState<CoinAwardEventDetail | null>(null);

  useEffect(() => {
    let timeout: number | null = null;
    const unsub = subscribeCoinAward((detail) => {
      setEvt(detail);
      if (timeout !== null) window.clearTimeout(timeout);
      const dur = prefersReducedMotion() ? REDUCED_MS : VISIBLE_MS;
      timeout = window.setTimeout(() => {
        setEvt((cur) => (cur && cur.seq === detail.seq ? null : cur));
        timeout = null;
      }, dur);
    });
    return () => {
      unsub();
      if (timeout !== null) window.clearTimeout(timeout);
    };
  }, []);

  const reduced = prefersReducedMotion();
  const show = evt !== null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-4 left-1/2 -translate-x-1/2 z-[60] select-none"
    >
      <AnimatePresence>
        {show && evt && (
          <motion.div
            key={evt.seq}
            initial={{ opacity: 0, y: reduced ? 0 : -8, scale: reduced ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduced ? 0 : -8, scale: reduced ? 1 : 0.98 }}
            transition={{ duration: reduced ? 0.15 : 0.25, ease: "easeOut" }}
            className="px-3.5 py-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-purple-950 font-bold text-sm shadow-lg border border-amber-200/80"
          >
            +{evt.amount} 🪙 <span className="opacity-70 font-medium">({friendlyLabel(evt.source, evt.passiveBuildingIds)})</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
