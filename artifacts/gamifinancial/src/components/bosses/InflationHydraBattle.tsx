/**
 * Phase 5 — Inflation Hydra boss mechanic: rising-prices reallocation.
 *
 * Four rounds of household budgeting. Each round ramps prices on food and
 * rent. The player allocates from a shrinking-purchasing-power budget across
 * food / rent / savings buckets via the shared `ResourceAllocationChallenge`
 * component (the same UI used in Resource Challenges) — that's the explicit
 * Phase-1 reuse the brief calls for. To "survive" a round the player must
 * meet minimum spend on both food and rent; remainder rolls into savings and
 * counts toward the score.
 */
import { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BASE_PRICES,
  INFLATION_MIN_FOOD_UNITS,
  INFLATION_MIN_RENT_UNITS,
  INFLATION_ROUNDS,
} from "../../data/inflationHydraData";
import { INFLATION_HYDRA_WIN_THRESHOLD } from "../../config/phase5Tuning";
import { prefersReducedMotion } from "../../services/userPreferences";
import { ResourceAllocationChallenge } from "../ResourceAllocationChallenge";
import type { AllocationChallenge, Bucket } from "../../types/interactions";

interface Props {
  onComplete: (won: boolean, score: number) => void;
}

function buildRoundChallenge(roundIdx: number): {
  challenge: AllocationChallenge;
  foodPrice: number;
  rentPrice: number;
  minFoodSpend: number;
  minRentSpend: number;
} {
  const round = INFLATION_ROUNDS[roundIdx];
  const foodPrice = Math.round(BASE_PRICES.food * round.priceMultiplier);
  const rentPrice = Math.round(BASE_PRICES.rent * round.priceMultiplier);
  const minFoodSpend = foodPrice * INFLATION_MIN_FOOD_UNITS;
  const minRentSpend = rentPrice * INFLATION_MIN_RENT_UNITS;
  // Snap budget DOWN to the nearest multiple of the allocation step (5)
  // so the underlying ResourceAllocationChallenge can hit zero remaining.
  const STEP = 5;
  const budget = Math.floor(round.budget / STEP) * STEP;
  // statKey/multiplier are inert in this boss — handleAllocation reads the
  // numeric spend by bucket id directly. We pass valid stat keys to satisfy
  // the type contract without affecting any real stat.
  const buckets: Bucket[] = [
    {
      id: `food-${roundIdx}`,
      label: `Food (${foodPrice}/unit)`,
      emoji: "🍎",
      statKey: "health",
      multiplier: 1,
    },
    {
      id: `rent-${roundIdx}`,
      label: `Rent (${rentPrice}/unit)`,
      emoji: "🏠",
      statKey: "health",
      multiplier: 1,
    },
    {
      id: `savings-${roundIdx}`,
      label: "Savings",
      emoji: "💰",
      statKey: "cash",
      multiplier: 1,
    },
  ];
  const challenge: AllocationChallenge = {
    id: `inflation-round-${roundIdx}`,
    kind: "allocation",
    prompt: round.headline,
    budget,
    buckets,
    shortLesson:
      "Inflation eats the same coin twice — first at the till, then in your savings.",
    xpReward: 0,
    coinReward: 0,
  };
  return { challenge, foodPrice, rentPrice, minFoodSpend, minRentSpend };
}

export function InflationHydraBattle({ onComplete }: Props) {
  const reduced = prefersReducedMotion();
  const [roundIdx, setRoundIdx] = useState(0);
  const [survived, setSurvived] = useState(0);
  const [savedTotal, setSavedTotal] = useState(0);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const finishedRef = useRef(false);

  const { challenge, minFoodSpend, minRentSpend } = useMemo(
    () => buildRoundChallenge(roundIdx),
    [roundIdx],
  );

  const handleAllocation = (allocation: Record<string, number>) => {
    if (finishedRef.current || resultMsg) return;
    const foodSpent = allocation[`food-${roundIdx}`] ?? 0;
    const rentSpent = allocation[`rent-${roundIdx}`] ?? 0;
    const savings = allocation[`savings-${roundIdx}`] ?? 0;
    const meetsFood = foodSpent >= minFoodSpend;
    const meetsRent = rentSpent >= minRentSpend;
    const ok = meetsFood && meetsRent;
    const nextSurvived = ok ? survived + 1 : survived;
    if (ok) {
      setSurvived(nextSurvived);
      setSavedTotal((s) => s + savings);
      setResultMsg(`Survived. Saved ${savings} this round.`);
    } else {
      const missing = !meetsFood ? "food" : "rent";
      setResultMsg(`Not enough ${missing}. The hydra grew a head.`);
    }
    window.setTimeout(() => {
      const nextRound = roundIdx + 1;
      if (nextRound >= INFLATION_ROUNDS.length) {
        finishedRef.current = true;
        const won = nextSurvived >= INFLATION_HYDRA_WIN_THRESHOLD;
        onComplete(won, nextSurvived);
        return;
      }
      setRoundIdx(nextRound);
      setResultMsg(null);
    }, 1300);
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex items-center justify-between mb-2 text-white px-1">
        <div className="text-purple-200 font-black text-sm">
          Round {roundIdx + 1} / {INFLATION_ROUNDS.length}
        </div>
        <div className="text-emerald-200 font-black text-sm">💰 Saved {savedTotal}</div>
      </div>
      <div className="rounded-2xl bg-teal-950/40 border-2 border-teal-300/30 p-3 mb-3">
        <div className="text-teal-200 text-[10px] uppercase tracking-wider font-black mb-1">
          🐲 Inflation Hydra
        </div>
        <p className="text-white text-sm font-bold">{challenge.prompt}</p>
        <div className="text-teal-200/80 text-xs mt-1">
          Cover at least {minFoodSpend} food & {minRentSpend} rent. The rest becomes savings.
        </div>
      </div>

      {/* Reuses the shared allocation UI. Re-mounted per round via key. */}
      <ResourceAllocationChallenge
        key={challenge.id}
        challenge={challenge}
        onComplete={handleAllocation}
      />

      <AnimatePresence>
        {resultMsg && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.1 : 0.25 }}
            className="mt-3 rounded-2xl p-3 border-2 bg-white/10 border-white/20 text-white text-sm"
            role="status"
          >
            {resultMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
