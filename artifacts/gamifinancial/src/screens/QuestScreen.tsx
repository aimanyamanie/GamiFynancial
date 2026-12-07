import { useState, useMemo, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { QUEST_WORLDS } from "../data/quests";
import type { QuestOption } from "../data/quests";
import { ACTION_TONE } from "../config/designRules";
import { track } from "../services/telemetry";

const ENCOURAGEMENTS = [
  "Think carefully — you've got this! 💪",
  "Trust your instincts — what feels right? 🎯",
  "Pick carefully — you still earn some XP for trying! 📖",
  "There's no shame in guessing — every try teaches something! 🌱",
];

/**
 * Fisher-Yates shuffle driven by a numeric seed (LCG).
 * Pass a URL `?seed=<n>` to pin the order for QA replay.
 * Without the param, the seed is fresh each mount so the same quest
 * shows options in a different order every time the screen appears.
 */
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed & 0x7fffffff;
  function rand() {
    s = (s * 1664525 + 1013904223) & 0x7fffffff;
    return s / 0x7fffffff;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuestScreen() {
  const { state, submitAnswer, backToKingdom } = useGame();
  const { activeQuest, player } = state;
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  // Capture shuffle seed once on mount.
  // ?seed=<n> in the URL pins the order for QA replay; otherwise fresh random.
  const shuffleSeedRef = useRef<number | null>(null);
  if (shuffleSeedRef.current === null) {
    const param =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("seed")
        : null;
    shuffleSeedRef.current =
      param !== null ? parseInt(param, 10) : Math.floor(Math.random() * 0x7fffffff);
  }
  const shuffleSeed = shuffleSeedRef.current;

  const shuffledOptions = useMemo<QuestOption[]>(() => {
    if (!activeQuest) return [];
    return seededShuffle(activeQuest.options, shuffleSeed);
  }, [activeQuest, shuffleSeed]);

  // Emit action.tone.rendered for each option when a new quest is displayed.
  useEffect(() => {
    if (!activeQuest || shuffledOptions.length === 0) return;
    for (const option of shuffledOptions) {
      track("action.tone.rendered", { tone: option.tone ?? "neutral", screen: "quest" });
    }
  // activeQuest.id is the stable quest identity; shuffledOptions is derived from it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuest?.id]);

  if (!activeQuest) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900">
        <div className="text-white text-xl">No quest active.</div>
      </div>
    );
  }

  const worldData = QUEST_WORLDS.find((w) => w.name === activeQuest.world);
  const encouragement = ENCOURAGEMENTS[activeQuest.id.charCodeAt(activeQuest.id.length - 1) % ENCOURAGEMENTS.length];
  const isFirstQuest = player.completedQuestIds.length === 0;

  const handleSubmit = () => {
    if (selectedOptionId !== null) submitAnswer(selectedOptionId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900 flex flex-col">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 py-2 pt-safe shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button
            onClick={backToKingdom}
            className="text-purple-300 text-sm py-2 pr-4 min-touch flex items-center"
            aria-label="Back to Kingdom"
          >
            ← Kingdom
          </button>
          <div className="text-center">
            <div className="text-white font-bold text-sm">{worldData?.icon} {activeQuest.world}</div>
          </div>
          <div className="flex items-center gap-1 text-yellow-400 text-sm font-bold py-2 pl-4 min-touch">
            ✨ +{activeQuest.xpReward}
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-md mx-auto w-full p-4 flex flex-col gap-4 overflow-y-auto">

        {/* First quest guidance tip */}
        {isFirstQuest && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-500/20 border border-emerald-400/40 rounded-2xl px-4 py-3 flex items-start gap-3"
          >
            <span className="text-xl shrink-0 mt-0.5">👋</span>
            <div>
              <div className="text-emerald-200 font-bold text-sm">Your first quest!</div>
              <div className="text-emerald-100 text-xs mt-0.5 leading-snug">
                Read the scenario carefully, pick the best answer, and tap Submit. You earn XP even if you get it wrong — learning counts!
              </div>
            </div>
          </motion.div>
        )}

        {/* Quest Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-3xl p-5 shadow-2xl border border-white/10 ${worldData?.bgColor ?? "bg-white/10"}`}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl select-none">{worldData?.icon}</span>
            <span className={`text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
              worldData ? "bg-black/10 text-gray-700" : "bg-white/20 text-purple-200"
            }`}>Quest</span>
          </div>
          <h2 className="text-gray-900 text-xl font-black mb-2 leading-tight">{activeQuest.title}</h2>
          <p className="text-gray-700 text-base leading-relaxed">{activeQuest.scenario}</p>

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 bg-yellow-100 text-yellow-700 rounded-full font-bold text-xs">
              ✨ {activeQuest.xpReward} XP
            </span>
            <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full font-bold text-xs">
              🪙 {activeQuest.coinReward} Coins
            </span>
            {activeQuest.buildingUnlocked && (
              <span className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full font-bold text-xs">
                🏗️ Unlocks: {activeQuest.buildingUnlocked}
              </span>
            )}
          </div>
        </motion.div>

        {/* Answer options — shuffled each quest via seeded Fisher-Yates */}
        <div className="space-y-3 flex-1">
          <h3 className="text-purple-200 text-sm font-semibold">Choose the best answer:</h3>
          {shuffledOptions.map((option, i) => {
            const tone = ACTION_TONE[option.tone ?? "neutral"];
            const isSelected = selectedOptionId === option.id;
            return (
              <motion.button
                key={option.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => setSelectedOptionId(option.id)}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-150 min-touch ${
                  isSelected
                    ? "bg-white border-yellow-400 shadow-lg"
                    : `${tone.bg} ${tone.border} active:opacity-80`
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                    isSelected
                      ? "border-yellow-400 bg-yellow-400 text-purple-900"
                      : `${tone.border} ${tone.text}`
                  }`}>
                    {String.fromCharCode(65 + i)}
                  </div>
                  <span className={`font-medium text-sm leading-snug ${isSelected ? "text-gray-800" : tone.text}`}>
                    {tone.emoji ? <span aria-hidden>{tone.emoji} </span> : null}{option.text}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Submit */}
        <div className="pb-safe">
          <button
            onClick={handleSubmit}
            disabled={selectedOptionId === null}
            className={`w-full py-4 rounded-2xl font-black text-lg transition-all duration-150 min-touch ${
              selectedOptionId !== null
                ? "bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95"
                : "bg-white/10 text-white/30 cursor-not-allowed"
            }`}
          >
            Submit Answer →
          </button>
          <p className="text-purple-400 text-xs text-center mt-2">{encouragement}</p>
        </div>
      </div>
    </div>
  );
}
