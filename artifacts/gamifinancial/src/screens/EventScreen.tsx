import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";

const VIBE_STYLES: Record<string, { bg: string; border: string; chip: string; chipText: string }> = {
  storm: {
    bg: "from-rose-900/60 via-red-900/50 to-orange-900/40",
    border: "border-rose-400/50",
    chip: "bg-rose-500/30",
    chipText: "text-rose-100",
  },
  warning: {
    bg: "from-amber-900/50 via-orange-900/40 to-yellow-900/30",
    border: "border-amber-400/50",
    chip: "bg-amber-500/30",
    chipText: "text-amber-100",
  },
  sun: {
    bg: "from-yellow-700/40 via-amber-700/30 to-orange-700/30",
    border: "border-yellow-400/50",
    chip: "bg-yellow-500/30",
    chipText: "text-yellow-100",
  },
  neutral: {
    bg: "from-indigo-900/50 via-purple-900/40 to-violet-900/30",
    border: "border-indigo-400/50",
    chip: "bg-indigo-500/30",
    chipText: "text-indigo-100",
  },
};

const VIBE_BANNER: Record<string, { icon: string; label: string }> = {
  storm: { icon: "⛈️", label: "Storm Event" },
  warning: { icon: "⚠️", label: "Warning Event" },
  sun: { icon: "☀️", label: "Bright Event" },
  neutral: { icon: "🪶", label: "Steady Moment" },
};

const STYLE_BADGE: Record<string, { label: string; class: string }> = {
  safe: { label: "Safe", class: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" },
  smart: { label: "Smart", class: "bg-cyan-500/20 text-cyan-200 border-cyan-400/30" },
  balanced: { label: "Balanced", class: "bg-blue-500/20 text-blue-200 border-blue-400/30" },
  aggressive: { label: "Aggressive", class: "bg-orange-500/20 text-orange-200 border-orange-400/30" },
  risky: { label: "Risky", class: "bg-rose-500/20 text-rose-200 border-rose-400/30" },
};

export function EventScreen() {
  const { state, submitDecision, navigateTo } = useGame();
  const event = state.activeEvent;
  const player = state.player;

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900 p-4">
        <div className="text-white text-center">
          <p>No event loaded.</p>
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

  const vibe = VIBE_STYLES[event.vibe];
  const banner = VIBE_BANNER[event.vibe];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between py-3">
          <button
            onClick={() => navigateTo("dashboard")}
            className="text-purple-300 text-sm flex items-center gap-1 min-touch"
          >
            ← Kingdom
          </button>
          <div className="text-purple-300 text-xs font-bold">
            Turn {player.turn + 1}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-4 pb-safe">
          {/* Event banner */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl overflow-hidden border-2 ${vibe.border} bg-gradient-to-br ${vibe.bg}`}
          >
            <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between">
              <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-bold ${vibe.chip} ${vibe.chipText}`}>
                <span>{banner.icon}</span>
                <span>{banner.label}</span>
              </div>
              <div className="text-white/60 text-[11px] uppercase tracking-wider font-bold">
                {event.category}
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-start gap-3 mb-3">
                <motion.div
                  initial={{ scale: 0.6, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 240, damping: 14 }}
                  className="text-5xl select-none shrink-0"
                >
                  {event.icon}
                </motion.div>
                <div className="min-w-0">
                  <h2 className="text-white text-xl font-black leading-tight">{event.title}</h2>
                  <p className="text-purple-200 text-sm mt-2 leading-snug">{event.story}</p>
                </div>
              </div>
              <div className="bg-black/30 rounded-xl px-3 py-2 mt-3 flex items-center gap-2">
                <span className="text-purple-300 text-[10px] uppercase tracking-wider font-bold">Concept:</span>
                <span className="text-purple-100 text-xs font-semibold">{event.concept}</span>
              </div>
            </div>
          </motion.div>

          {/* Decision prompt */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-center"
          >
            <div className="text-yellow-300 font-black text-sm uppercase tracking-wider">
              👑 Your Decision
            </div>
            <p className="text-white/70 text-xs mt-1">How will your kingdom respond?</p>
          </motion.div>

          {/* Choices */}
          <div className="space-y-2">
            {event.choices.map((choice, idx) => {
              const styleBadge = choice.style ? STYLE_BADGE[choice.style] : null;
              return (
                <motion.button
                  key={idx}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + idx * 0.06 }}
                  onClick={() => submitDecision(idx)}
                  className="w-full text-left bg-white/8 hover:bg-white/12 active:bg-white/15 transition-colors rounded-2xl p-4 border border-white/15 min-touch"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl select-none shrink-0 mt-0.5">
                      {choice.emoji ?? String.fromCharCode(65 + idx)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-white font-semibold text-sm leading-snug">
                        {choice.label}
                      </div>
                      {styleBadge && (
                        <div className={`inline-block mt-1.5 px-2 py-0.5 rounded-full border text-[10px] font-bold ${styleBadge.class}`}>
                          {styleBadge.label}
                        </div>
                      )}
                    </div>
                    <span className="text-purple-300 text-xl shrink-0">→</span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Hint footer */}
          <div className="text-center text-purple-400 text-[11px] mt-2">
            Each choice changes multiple kingdom stats. Think carefully.
          </div>
        </div>
      </div>
    </div>
  );
}
