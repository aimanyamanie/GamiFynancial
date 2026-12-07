import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { ResourceAllocationChallenge } from "../components/ResourceAllocationChallenge";
import { MagnusVerdictChip } from "../components/MagnusVerdictChip";
import { getRoyalAdvisor } from "../data/royalAdvisor";
import { calculateAllocationDeltas } from "../services/resourceAllocationEngine";
import type { StatDelta } from "../types/interactions";
import type { StatKey } from "../data/kingdomStats";
import type { AppliedDelta } from "../data/kingdomEvents";

// Synthesize portfolio deltas from an allocation's combined StatDelta so
// Magnus can score the outcome through the shared scoreChoiceVerdict path
// (parallel to coinCatcherVerdictDeltas / bossVerdictDeltas).
//
// `before`/`after` are intent-only here — the chip just needs `change` and
// the StatKey to score direction. The real before→after lives on the
// ConsequenceScreen (which the player advances to after this view).
export function allocationVerdictDeltas(combined: StatDelta): AppliedDelta[] {
  const out: AppliedDelta[] = [];
  for (const k of Object.keys(combined) as StatKey[]) {
    const v = combined[k] ?? 0;
    if (v === 0) continue;
    out.push({ key: k, before: 0, after: v, change: v });
  }
  return out;
}

export function AllocationChallengeScreen() {
  const { state, submitAllocation, navigateTo } = useGame();
  const challenge = state.activeAllocation;
  const ageBand = state.player.ageBand ?? "14-17";
  const advisor = getRoyalAdvisor(state.player.royalAdvisorId);
  const [pending, setPending] = useState<Record<string, number> | null>(null);

  const verdictDeltas = useMemo(() => {
    if (!challenge || !pending) return [] as AppliedDelta[];
    const calc = calculateAllocationDeltas(challenge, pending);
    return allocationVerdictDeltas(calc.combinedDeltas);
  }, [challenge, pending]);

  if (!challenge) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900 p-4">
        <div className="text-white text-center">
          <p>No allocation challenge loaded.</p>
          <button
            onClick={() => navigateTo("kingdom")}
            className="mt-4 px-4 py-2 bg-white/10 rounded-lg"
          >
            Back to Kingdom
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between py-3">
          <button
            onClick={() => navigateTo("kingdom")}
            className="text-purple-300 text-sm flex items-center gap-1 min-touch"
          >
            ← Kingdom
          </button>
          <div className="flex items-center gap-2">
            <span className="bg-amber-500/30 border border-amber-400/30 rounded-full px-2.5 py-1 text-amber-200 text-[10px] font-bold uppercase tracking-wider">
              🧮 Allocation Challenge
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-4 pb-safe">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 18 }}
            className="rounded-3xl p-5 text-center bg-gradient-to-br from-amber-500/20 via-yellow-500/15 to-orange-500/10 border border-amber-400/30"
          >
            <div className="text-4xl mb-2 select-none">🏗️</div>
            <div className="text-white/85 text-[11px] font-bold uppercase tracking-wider">
              Resource Allocation
            </div>
            <p className="text-white/90 text-sm mt-1 leading-snug">
              {pending
                ? `${advisor.name} has read your plan. Continue to see the kingdom-wide ripple.`
                : "Drag coins into buckets to allocate your budget wisely."}
            </p>
          </motion.div>

          {pending ? (
            <div className="space-y-3">
              <MagnusVerdictChip
                deltas={verdictDeltas}
                ageBand={ageBand}
                eventId={`allocation-${challenge.id}`}
                seedSuffix={Object.entries(pending)
                  .map(([k, v]) => `${k}:${v}`)
                  .join("|")}
                advisor={advisor}
              />
              <button
                onClick={() => submitAllocation(pending)}
                className="w-full py-4 rounded-2xl font-black text-lg bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95 transition-transform min-touch"
              >
                See the Consequence →
              </button>
              <button
                onClick={() => setPending(null)}
                className="w-full py-2.5 rounded-2xl text-purple-200 text-xs font-bold border border-white/10 bg-white/5 active:scale-95 transition-transform min-touch"
              >
                ← Revise allocation
              </button>
            </div>
          ) : (
            <ResourceAllocationChallenge
              challenge={challenge}
              onComplete={setPending}
            />
          )}
        </div>
      </div>
    </div>
  );
}
