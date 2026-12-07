import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import type { StrategyDimension } from "../data/strategyScore";

function DimensionRow({ dim, idx }: { dim: StrategyDimension; idx: number }) {
  const tone =
    dim.score >= 70 ? "text-emerald-300" :
    dim.score >= 50 ? "text-amber-300" : "text-rose-300";
  const barColor =
    dim.score >= 70 ? "from-emerald-400 to-teal-500" :
    dim.score >= 50 ? "from-amber-400 to-orange-500" : "from-rose-400 to-pink-500";

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 + idx * 0.07 }}
      className="bg-white/5 rounded-xl p-3 border border-white/10"
    >
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg select-none">{dim.emoji}</span>
          <span className="text-white text-sm font-bold truncate">{dim.label}</span>
        </div>
        <span className={`font-black text-base ${tone}`}>{dim.score}</span>
      </div>
      <div className="h-1.5 bg-black/30 rounded-full overflow-hidden mb-2">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${dim.score}%` }}
          transition={{ duration: 0.8, delay: 0.2 + idx * 0.07 }}
          className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
        />
      </div>
      <div className="text-white/70 text-xs leading-snug">{dim.insight}</div>
    </motion.div>
  );
}

export function StrategyScoreScreen() {
  const { state, navigateTo } = useGame();
  const score = state.lastStrategyScore;
  const turn = state.player.turn;

  if (!score) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900">
        <div className="text-white text-center">
          <p>No score yet.</p>
          <button
            onClick={() => navigateTo("dashboard")}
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
        <div className="max-w-md mx-auto py-3 text-center">
          <div className="text-purple-300 text-xs uppercase font-bold tracking-wider">
            Turn {turn} Strategy Review
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-4 pb-safe">
          {/* Total score banner */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 240, damping: 16 }}
            className="rounded-3xl p-6 text-center shadow-2xl bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-700 border border-white/20"
          >
            <div className="text-5xl mb-2 select-none">📊</div>
            <div className="text-white/80 text-xs font-bold uppercase tracking-widest">
              Strategy Score
            </div>
            <motion.div
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 220 }}
              className="text-white text-6xl font-black my-1"
            >
              {score.total}
            </motion.div>
            <div className={`text-2xl font-black ${score.gradeColor}`}>{score.grade}</div>
            <p className="text-white/85 text-sm mt-2 leading-snug">{score.headline}</p>
          </motion.div>

          {/* Dimensions */}
          <div className="space-y-2">
            {score.dimensions.map((dim, idx) => (
              <DimensionRow key={dim.key} dim={dim} idx={idx} />
            ))}
          </div>

          {/* Reminder */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-cyan-400/10 rounded-2xl p-4 border border-cyan-400/25 text-center"
          >
            <div className="text-cyan-300 text-[10px] font-bold uppercase tracking-wider mb-1">
              💡 Remember
            </div>
            <p className="text-white/95 text-xs leading-relaxed">
              Smart play isn't about chasing the highest profits — it's about balancing growth, risk, and resilience so your kingdom thrives across many events.
            </p>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            onClick={() => navigateTo(state.pendingJournal ? "journal" : "dashboard")}
            className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-base text-purple-950 shadow-lg active:scale-95 transition-transform min-touch"
          >
            {state.pendingJournal ? "📔  Write in your Kingdom Journal" : "🏰  Return to Kingdom"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
