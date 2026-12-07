import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { STAT_META } from "../data/kingdomStats";
import type { StatKey } from "../data/kingdomStats";
import type { AppliedDelta } from "../data/kingdomEvents";
import { MagnusVerdictChip } from "../components/MagnusVerdictChip";
import { getRoyalAdvisor } from "../data/royalAdvisor";
function isPositiveChange(key: StatKey, change: number): boolean {
  const meta = STAT_META[key];
  if (meta.goodDirection === "up") return change > 0;
  return change < 0;
}

function StatChangeRow({ delta }: { delta: AppliedDelta }) {
  const meta = STAT_META[delta.key];
  const positive = isPositiveChange(delta.key, delta.change);
  const arrow = delta.change > 0 ? "▲" : "▼";
  const sign = delta.change > 0 ? "+" : "";
  const color = positive ? "text-emerald-300" : "text-rose-300";
  const bg = positive ? "bg-emerald-500/10 border-emerald-400/20" : "bg-rose-500/10 border-rose-400/20";

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      className={`flex items-center justify-between rounded-xl px-3 py-2.5 border ${bg}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-lg select-none shrink-0">{meta.emoji}</span>
        <div className="min-w-0">
          <div className="text-white text-sm font-semibold truncate">{meta.shortLabel}</div>
          <div className="text-white/50 text-[11px]">
            {delta.before} → {delta.after}
          </div>
        </div>
      </div>
      <div className={`font-black text-base flex items-center gap-1 shrink-0 ${color}`}>
        <span className="text-xs">{arrow}</span>
        <span>{sign}{delta.change}</span>
      </div>
    </motion.div>
  );
}

export function ConsequenceScreen() {
  const { state, continueAfterConsequence } = useGame();
  const decision = state.lastDecision;
  const ageBand = state.player.ageBand ?? "14-17";
  const advisor = getRoyalAdvisor(state.player.royalAdvisorId);

  if (!decision) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900">
        <div className="text-white">No decision recorded.</div>
      </div>
    );
  }

  const { event, choice, deltas, xpGained, coinsGained, oldLevel, newLevel, turn, delayedFires } = decision;
  const didLevelUp = newLevel > oldLevel;

  // Sort: positive changes first, then negative
  const sortedDeltas = [...deltas].sort((a, b) => {
    const aPos = isPositiveChange(a.key, a.change) ? -1 : 1;
    const bPos = isPositiveChange(b.key, b.change) ? -1 : 1;
    return aPos - bPos;
  });

  // Compute net "feeling" — net positive vs net negative
  const positives = deltas.filter((d) => isPositiveChange(d.key, d.change)).length;
  const isOverallGood = positives >= deltas.length / 2;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between py-3">
          <div className="text-purple-300 text-xs">
            Turn {turn} Result
          </div>
          <div className="text-purple-300 text-xs font-bold">
            ✨ {xpGained} XP earned
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-3 pb-safe">
          {/* Magnus verdict chip — strategic (portfolio-aware) read on the
              player's choice. Per-stat row colors below stay literal. */}
          {/* Revision 5: the First Paycheck Story already ends with its own lesson and
              score, so the generic portfolio verdict is not shown for it. */}
          {decision.event.id !== "quest-first-job-cashflow" && (
          <MagnusVerdictChip
            deltas={decision.deltas}
            ageBand={ageBand}
            eventId={decision.event.id}
            seedSuffix={decision.turn}
            advisor={advisor}
          />
          )}

          {/* Result banner */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 240, damping: 16 }}
            className={`rounded-3xl p-5 text-center shadow-2xl ${
              isOverallGood
                ? "bg-gradient-to-br from-emerald-500 to-teal-600"
                : "bg-gradient-to-br from-amber-500 to-orange-600"
            }`}
          >
            <div className="text-5xl mb-2 select-none">{event.icon}</div>
            <div className="text-white text-xs font-bold uppercase tracking-wider opacity-80">
              You chose
            </div>
            <h2 className="text-white text-lg font-black leading-tight mt-1">
              {choice.label}
            </h2>
          </motion.div>

          {/* Consequence narrative */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white/8 rounded-2xl p-4 border border-white/15"
          >
            <div className="text-purple-300 text-[10px] font-bold uppercase tracking-wider mb-1.5">
              📜 What Happened
            </div>
            <p className="text-white text-sm leading-snug">{choice.consequence}</p>
          </motion.div>

          {/* Delayed consequence callout — surfaces ripple effects from
              earlier turns that fired this turn. */}
          {delayedFires && delayedFires.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="rounded-2xl p-3 border-2 bg-amber-500/15 border-amber-400/40"
            >
              <div className="flex items-start gap-3">
                <div className="text-2xl select-none shrink-0">⏰</div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                    Past Decision Caught Up
                  </div>
                  {delayedFires.map((fire, i) => {
                    const chips = (Object.keys(fire.delta) as StatKey[]).map((k) => {
                      const v = fire.delta[k]!;
                      const meta = STAT_META[k];
                      const positive = isPositiveChange(k, v);
                      const sign = v > 0 ? "+" : "";
                      const color = positive
                        ? "bg-emerald-400/15 text-emerald-200 border-emerald-400/30"
                        : "bg-rose-400/15 text-rose-200 border-rose-400/30";
                      return (
                        <span
                          key={k}
                          className={`text-[10px] px-1.5 py-0.5 rounded border ${color} font-semibold inline-flex items-center gap-1 mr-1`}
                        >
                          <span>{meta.emoji}</span>
                          <span>{sign}{v}</span>
                        </span>
                      );
                    });
                    return (
                      <div key={i}>
                        <p className="text-white text-xs leading-snug">{fire.message}</p>
                        <div className="mt-1 flex flex-wrap">{chips}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* Stat changes */}
          {sortedDeltas.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/5 rounded-2xl p-4 border border-white/10"
            >
              <div className="text-purple-300 text-[10px] font-bold uppercase tracking-wider mb-2">
                📊 Kingdom Stats Changed
              </div>
              <div className="space-y-1.5">
                {sortedDeltas.map((d) => (
                  <StatChangeRow key={d.key} delta={d} />
                ))}
              </div>
            </motion.div>
          )}

          {/* Rewards */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="flex gap-2"
          >
            <div className="flex-1 bg-yellow-400/15 border border-yellow-400/30 rounded-xl p-3 flex items-center gap-2">
              <span className="text-2xl select-none">✨</span>
              <div>
                <div className="text-yellow-300 font-black text-lg leading-none">+{xpGained}</div>
                <div className="text-yellow-200/70 text-[10px]">XP</div>
              </div>
            </div>
            {coinsGained > 0 && (
              <div className="flex-1 bg-amber-400/15 border border-amber-400/30 rounded-xl p-3 flex items-center gap-2">
                <span className="text-2xl select-none">🪙</span>
                <div>
                  <div className="text-amber-300 font-black text-lg leading-none">+{coinsGained}</div>
                  <div className="text-amber-200/70 text-[10px]">Coins</div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Level up celebration */}
          {didLevelUp && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 280, damping: 16, delay: 0.3 }}
              className="bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl p-3 text-center shadow-lg"
            >
              <div className="text-2xl mb-0.5 select-none">🎊</div>
              <div className="text-purple-900 font-black text-sm">LEVEL UP! Now Level {newLevel}</div>
            </motion.div>
          )}

          {/* Continue button */}
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            onClick={continueAfterConsequence}
            className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-base text-purple-950 shadow-lg active:scale-95 transition-transform min-touch"
          >
            ▶️  Continue to Next Turn
          </motion.button>
        </div>
      </div>
    </div>
  );
}
