import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { PREP_STRATEGIES } from "../data/prepStrategies";
import type { PrepStrategy } from "../data/prepStrategies";
import { STAT_META } from "../data/kingdomStats";
import type { StatKey } from "../data/kingdomStats";

function isPositiveChange(key: StatKey, change: number): boolean {
  const meta = STAT_META[key];
  if (meta.goodDirection === "up") return change > 0;
  return change < 0;
}

function PrepCard({ strategy, onPick, index }: { strategy: PrepStrategy; onPick: () => void; index: number }) {
  const previewKeys = Object.keys(strategy.immediateDelta) as StatKey[];

  return (
    <motion.button
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.05 }}
      onClick={onPick}
      className={`w-full text-left rounded-2xl p-4 border-2 bg-gradient-to-br ${strategy.accent} active:scale-[0.98] transition-transform min-touch`}
    >
      <div className="flex items-start gap-3">
        <div className="text-3xl select-none shrink-0">{strategy.emoji}</div>
        <div className="min-w-0 flex-1">
          <div className="text-white font-black text-base leading-tight">
            {strategy.label}
          </div>
          <div className="text-white/70 text-xs mt-0.5">{strategy.summary}</div>
          <p className="text-white/85 text-xs mt-2 leading-snug">
            {strategy.description}
          </p>

          {/* Stat preview chips */}
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {previewKeys.map((k) => {
              const v = strategy.immediateDelta[k]!;
              const positive = isPositiveChange(k, v);
              const meta = STAT_META[k];
              const sign = v > 0 ? "+" : "";
              const color = positive
                ? "bg-emerald-400/15 text-emerald-200 border-emerald-400/30"
                : "bg-rose-400/15 text-rose-200 border-rose-400/30";
              return (
                <span
                  key={k}
                  className={`text-[10px] px-1.5 py-0.5 rounded border ${color} font-semibold flex items-center gap-1`}
                >
                  <span>{meta.emoji}</span>
                  <span>{sign}{v}</span>
                </span>
              );
            })}
          </div>

          {/* What it cushions / amplifies */}
          {strategy.cushions && (
            <div className="mt-2.5 text-[11px] text-emerald-200/90 leading-snug">
              <span className="font-bold">🛡️ Cushions:</span> {strategy.cushions}
            </div>
          )}
          {strategy.amplifies && (
            <div className="mt-2.5 text-[11px] text-rose-200/90 leading-snug">
              <span className="font-bold">⚠️ Amplifies:</span> {strategy.amplifies}
            </div>
          )}
        </div>
      </div>
    </motion.button>
  );
}

export function PrepScreen() {
  const { state, navigateTo } = useGame();
  const nextTurn = state.player.turn + 1;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between py-3">
          <button
            onClick={() => navigateTo("dashboard")}
            className="text-purple-300 text-xs hover:text-white transition-colors"
          >
            ← Kingdom
          </button>
          <div className="text-purple-300 text-xs">
            Turn {nextTurn} · Prep Moment
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-3 pb-safe">
          {/* Hero banner */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 18 }}
            className="rounded-3xl p-5 text-center bg-gradient-to-br from-sky-500 via-indigo-500 to-purple-600 shadow-2xl"
          >
            <div className="text-5xl mb-2 select-none">🌩️</div>
            <div className="text-white/85 text-[11px] font-bold uppercase tracking-wider">
              Prepare Before the Storm
            </div>
            <h2 className="text-white text-xl font-black leading-tight mt-1">
              The world feels uncertain.
            </h2>
            <p className="text-white/95 text-sm mt-2 leading-snug">
              How will you prepare your kingdom? Your choice will affect the events that come next.
            </p>
          </motion.div>

          {/* Strategy choices */}
          <div className="space-y-2.5 pt-1">
            {PREP_STRATEGIES.map((strategy, i) => (
              <PrepCard
                key={strategy.id}
                strategy={strategy}
                index={i}
                onPick={() => navigateTo("dashboard")}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
