import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGame } from "../context/GameContext";
import {
  ALLOCATION_PRESETS,
  MACRO_EVENTS,
  EXPLANATION_QUESTION,
  REFLECTION_QUESTION,
  runSimulation,
  scoreDecision,
  type AllocationPreset,
  type MacroEventData,
  type SimulationResult,
  type DecisionScoreBreakdown,
} from "../data/fundManager";

// ─── Reusable components ──────────────────────────────────────────────────────

function AllocationBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-14 text-right text-xs text-gray-500 font-medium shrink-0">{label}</div>
      <div className="flex-1 h-3.5 bg-gray-100 rounded-full overflow-hidden">
        <motion.div
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={`h-full ${color} rounded-full`}
        />
      </div>
      <div className="w-8 text-xs font-bold text-gray-700 shrink-0">{value}%</div>
    </div>
  );
}

function ScoreBar({
  label, icon, points, max, feedback,
}: {
  label: string; icon: string; points: number; max: number; feedback: string;
}) {
  const pct = (points / max) * 100;
  const barColor =
    pct === 100 ? "bg-emerald-500"
    : pct >= 72  ? "bg-green-400"
    : pct >= 40  ? "bg-yellow-400"
    : "bg-red-400";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-sm font-bold text-gray-700">
          <span>{icon}</span><span>{label}</span>
        </div>
        <div className="text-sm font-black text-gray-800">
          {points}<span className="text-gray-400 font-normal text-xs"> / {max}</span>
        </div>
      </div>
      <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={`h-full ${barColor} rounded-full`}
        />
      </div>
      <p className="text-gray-500 text-xs leading-relaxed">{feedback}</p>
    </div>
  );
}

function MetricGauge({ label, icon, value, lowLabel, highLabel, colorFn }: {
  label: string; icon: string; value: number;
  lowLabel: string; highLabel: string;
  colorFn: (v: number) => string;
}) {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1 mb-1">
        <span className="text-sm">{icon}</span>
        <span className="text-xs font-semibold text-gray-600">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${value}%` }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className={`h-full rounded-full ${colorFn(value)}`}
          />
        </div>
        <span className={`text-sm font-black w-8 text-right ${colorFn(value).replace("bg-", "text-")}`}>
          {value}
        </span>
      </div>
      <div className="flex justify-between text-[10px] text-gray-400 mt-0.5 px-0.5">
        <span>{lowLabel}</span><span>{highLabel}</span>
      </div>
    </div>
  );
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PRESET_ICONS: Record<AllocationPreset, string> = {
  Safe:        "🛡️",
  Balanced:    "⚖️",
  Growth:      "📈",
  Speculative: "🚀",
};

const PRESET_TAGLINES: Record<AllocationPreset, string> = {
  Safe:        "Low risk · heavy bonds & cash",
  Balanced:    "Mix of growth and stability",
  Growth:      "High stocks · no crypto",
  Speculative: "High stocks + crypto bet",
};

const ASSET_COLORS = {
  Stocks: "bg-blue-500",
  Bonds:  "bg-emerald-500",
  Cash:   "bg-amber-400",
  Crypto: "bg-violet-500",
} as const;

type FundStep = "intro" | "setup" | "question" | "result" | "reflect";
const STEPS: FundStep[] = ["setup", "question", "result", "reflect"]; // dots only for these 4

// ─── Main screen ──────────────────────────────────────────────────────────────

export function FundManagerScreen() {
  const { navigateTo, state } = useGame();
  const { player } = state;

  const [step,            setStep]            = useState<FundStep>("intro");
  const [selectedPreset,  setSelectedPreset]  = useState<AllocationPreset | null>(null);
  const [selectedEvent,   setSelectedEvent]   = useState<MacroEventData | null>(null);
  const [selectedAnswer,  setSelectedAnswer]  = useState<number | null>(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [result,          setResult]          = useState<SimulationResult | null>(null);
  const [score,           setScore]           = useState<DecisionScoreBreakdown | null>(null);
  const [reflection,      setReflection]      = useState("");
  const [reflectDone,     setReflectDone]     = useState(false);

  const handleRunSimulation = () => {
    if (!selectedPreset || !selectedEvent) return;
    setResult(runSimulation(selectedPreset, selectedEvent));
    setStep("question");
  };

  const handleSubmitAnswer = () => {
    if (selectedAnswer === null) return;
    setAnswerSubmitted(true);
  };

  const handleSeeResults = () => {
    if (!result || !selectedPreset || selectedAnswer === null) return;
    const correct = EXPLANATION_QUESTION.options[selectedAnswer].isCorrect;
    setScore(scoreDecision(selectedPreset, result.event, result.totalReturn, correct));
    setStep("result");
  };

  const handleReset = () => {
    setStep("setup");
    setSelectedPreset(null);
    setSelectedEvent(null);
    setSelectedAnswer(null);
    setAnswerSubmitted(false);
    setResult(null);
    setScore(null);
    setReflection("");
    setReflectDone(false);
  };

  const answeredCorrectly =
    selectedAnswer !== null && EXPLANATION_QUESTION.options[selectedAnswer].isCorrect;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 py-2 pt-safe sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button
            onClick={() => navigateTo("kingdom")}
            className="text-purple-300 text-sm py-2 pr-4 min-touch flex items-center"
          >
            ← Kingdom
          </button>
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="text-white font-bold text-sm">💼 Fund Arena</div>
            {player.kingdomSageEarned && (
              <span
                title="Kingdom Sage — completed every main-story event"
                aria-label="Kingdom Sage badge"
                className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-yellow-400/20 text-yellow-200 border border-yellow-300/40"
              >
                <span aria-hidden className="select-none">📜</span>
                <span>Sage</span>
              </span>
            )}
          </div>
          <div className="flex gap-1.5">
            {step === "intro" ? (
              <div className="text-purple-400 text-xs">Step 1 of 4</div>
            ) : STEPS.map((s, i) => (
              <div
                key={s}
                className={`w-2 h-2 rounded-full transition-all ${
                  step === s
                    ? "bg-yellow-400 scale-125"
                    : STEPS.indexOf(step) > i
                    ? "bg-green-400"
                    : "bg-white/20"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 pb-safe overflow-y-auto">
        <AnimatePresence mode="wait">

          {/* ══ Step 0: Intro ════════════════════════════════════════════════ */}
          {step === "intro" && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="space-y-5 pt-2"
            >
              <div className="text-center">
                <div className="text-5xl mb-3 select-none">💼</div>
                <h1 className="text-white text-2xl font-black">Fund Arena</h1>
                <p className="text-purple-300 text-sm mt-1">Learn to manage risk like a professional investor</p>
              </div>

              {/* What is a fund */}
              <div className="bg-white/10 rounded-2xl p-5 border border-white/20 space-y-4">
                <div className="text-yellow-300 font-black text-sm uppercase tracking-wide text-center">
                  📖 Before you begin
                </div>

                <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                  <p className="text-white text-base leading-relaxed font-medium">
                    A <span className="text-yellow-300 font-black">fund</span> is a basket of investments. In this game, your fund can hold{" "}
                    <span className="text-blue-300 font-bold">stocks</span>,{" "}
                    <span className="text-emerald-300 font-bold">bonds</span>,{" "}
                    <span className="text-amber-300 font-bold">cash</span>, and{" "}
                    <span className="text-violet-300 font-bold">crypto</span>.
                  </p>
                </div>

                {/* Asset type quick guide */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { name: "Stocks", icon: "📈", color: "bg-blue-500/20 border-blue-400/30 text-blue-200", note: "High growth, high risk" },
                    { name: "Bonds", icon: "🏦", color: "bg-emerald-500/20 border-emerald-400/30 text-emerald-200", note: "Stable, lower return" },
                    { name: "Cash", icon: "💵", color: "bg-amber-500/20 border-amber-400/30 text-amber-200", note: "Safe but loses to inflation" },
                    { name: "Crypto", icon: "🪙", color: "bg-violet-500/20 border-violet-400/30 text-violet-200", note: "Very high risk & reward" },
                  ].map((a) => (
                    <div key={a.name} className={`rounded-xl p-3 border ${a.color}`}>
                      <div className="text-lg mb-1 select-none">{a.icon}</div>
                      <div className="font-bold text-sm">{a.name}</div>
                      <div className="text-xs opacity-75 mt-0.5">{a.note}</div>
                    </div>
                  ))}
                </div>

                <div className="bg-rose-500/10 border border-rose-400/20 rounded-xl p-4 space-y-2">
                  <p className="text-white/80 text-sm leading-relaxed">
                    ⛈️ <span className="text-white font-bold">Different economic storms affect each asset differently.</span>
                  </p>
                  <p className="text-white/80 text-sm leading-relaxed">
                    🎯 Your job is <span className="text-yellow-300 font-bold">not to get lucky</span>. Your job is to{" "}
                    <span className="text-yellow-300 font-bold">manage risk and explain your decision</span>.
                  </p>
                </div>
              </div>

              <div className="bg-purple-500/15 border border-purple-400/25 rounded-2xl p-4 text-center">
                <p className="text-purple-200 text-sm">
                  You'll pick a <span className="font-bold text-white">portfolio strategy</span>, face a{" "}
                  <span className="font-bold text-white">market event</span>, and explain your reasoning.
                </p>
              </div>

              <button
                onClick={() => setStep("setup")}
                className="w-full py-4 bg-gradient-to-r from-purple-500 to-violet-600 rounded-2xl font-black text-lg text-white shadow-lg active:opacity-90 transition-all min-touch"
              >
                💼 Build my portfolio →
              </button>

              <p className="text-purple-400 text-xs text-center">
                Fictional simulation for learning only — not real investing advice.
              </p>
            </motion.div>
          )}

          {/* ══ Step 1: Setup ═══════════════════════════════════════════════ */}
          {step === "setup" && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="space-y-5"
            >
              <div className="text-center pt-2">
                <h1 className="text-white text-2xl font-black">Build Your Portfolio</h1>
                <p className="text-purple-300 text-sm mt-1">
                  Pick a strategy → choose a storm → see the results
                </p>
              </div>

              <div className="bg-yellow-400/10 border border-yellow-400/20 rounded-2xl px-4 py-3">
                <p className="text-yellow-200 text-xs leading-relaxed">
                  💡 <span className="font-bold">Tip:</span> Think about how risky each portfolio is before picking a storm. There's no single "right" answer — your reasoning matters more than the outcome!
                </p>
              </div>

              {/* Portfolio presets */}
              <div className="bg-white/10 rounded-2xl p-4 border border-white/20">
                <h2 className="text-white font-bold mb-3">Step 1 — Pick a portfolio strategy</h2>
                <div className="space-y-2">
                  {(Object.keys(ALLOCATION_PRESETS) as AllocationPreset[]).map((preset) => {
                    const alloc = ALLOCATION_PRESETS[preset];
                    const isSelected = selectedPreset === preset;
                    return (
                      <button
                        key={preset}
                        onClick={() => setSelectedPreset(preset)}
                        className={`w-full text-left rounded-xl p-3 border-2 transition-all duration-200 ${
                          isSelected
                            ? "bg-white border-yellow-400 shadow-md"
                            : "bg-white/5 border-white/20 active:bg-white/15"
                        }`}
                      >
                        <div className={`font-bold text-sm mb-2 ${isSelected ? "text-gray-800" : "text-white"}`}>
                          {PRESET_ICONS[preset]} {preset}
                          <span className={`ml-2 font-normal text-xs ${isSelected ? "text-gray-500" : "text-purple-300"}`}>
                            — {PRESET_TAGLINES[preset]}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <AllocationBar label="Stocks" value={alloc.stocks} color="bg-blue-400" />
                          <AllocationBar label="Bonds"  value={alloc.bonds}  color="bg-emerald-400" />
                          <AllocationBar label="Cash"   value={alloc.cash}   color="bg-amber-400" />
                          <AllocationBar label="Crypto" value={alloc.crypto} color="bg-violet-400" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Event selection */}
              <div className="bg-white/10 rounded-2xl p-4 border border-white/20">
                <h2 className="text-white font-bold mb-3">Step 2 — Choose a market event</h2>
                <div className="space-y-2">
                  {MACRO_EVENTS.map((event) => {
                    const isSelected = selectedEvent?.name === event.name;
                    return (
                      <button
                        key={event.name}
                        onClick={() => setSelectedEvent(event)}
                        className={`w-full text-left rounded-xl p-3 border-2 transition-all duration-200 ${
                          isSelected
                            ? "bg-white border-yellow-400 shadow-md"
                            : "bg-white/5 border-white/20 active:bg-white/15"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="text-2xl mt-0.5 shrink-0">{event.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className={`font-bold text-sm ${isSelected ? "text-gray-800" : "text-white"}`}>
                              {event.name}
                            </div>
                            <div className={`text-xs mt-0.5 leading-snug ${isSelected ? "text-gray-600" : "text-purple-300"}`}>
                              {event.description}
                            </div>
                            <div className="flex gap-1.5 mt-2 flex-wrap">
                              {(["Stocks", "Bonds", "Cash", "Crypto"] as const).map((asset) => {
                                const key = asset.toLowerCase() as keyof typeof event.returns;
                                const val = event.returns[key];
                                return (
                                  <span
                                    key={asset}
                                    className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                                      val > 0
                                        ? isSelected ? "bg-green-100 text-green-700" : "bg-green-500/20 text-green-300"
                                        : isSelected ? "bg-red-100 text-red-600"     : "bg-red-500/20 text-red-300"
                                    }`}
                                  >
                                    {asset} {val > 0 ? "+" : ""}{val}%
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={handleRunSimulation}
                disabled={!selectedPreset || !selectedEvent}
                className={`w-full py-4 rounded-2xl font-black text-lg transition-all duration-200 min-touch ${
                  selectedPreset && selectedEvent
                    ? "bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95"
                    : "bg-white/10 text-white/30 cursor-not-allowed"
                }`}
              >
                Run Simulation →
              </button>
            </motion.div>
          )}

          {/* ══ Step 2: Knowledge check ══════════════════════════════════════ */}
          {step === "question" && result && (
            <motion.div
              key="question"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="space-y-5"
            >
              <div className="text-center pt-2">
                <div className="text-3xl mb-2">🧠</div>
                <h1 className="text-white text-2xl font-black">Quick Question</h1>
                <p className="text-purple-300 text-sm mt-1">
                  Answer before seeing your score.
                </p>
              </div>

              <div className="bg-white/10 rounded-2xl p-5 border border-white/20">
                <p className="text-white text-lg font-bold leading-snug mb-5">
                  {EXPLANATION_QUESTION.question}
                </p>

                <div className="space-y-2">
                  {EXPLANATION_QUESTION.options.map((option, i) => {
                    const isChosen  = selectedAnswer === i;
                    const isCorrect = option.isCorrect;
                    const revealed  = answerSubmitted;

                    let style = "bg-white/5 border-white/20 text-white active:bg-white/15";
                    if (revealed) {
                      if (isCorrect)             style = "bg-green-500/20 border-green-400 text-white";
                      else if (isChosen)         style = "bg-red-500/20 border-red-400 text-white";
                      else                       style = "bg-white/5 border-white/10 text-white/40";
                    } else if (isChosen) {
                      style = "bg-white border-yellow-400 text-gray-800 shadow-md";
                    }

                    return (
                      <button
                        key={i}
                        onClick={() => !answerSubmitted && setSelectedAnswer(i)}
                        disabled={answerSubmitted}
                        className={`w-full text-left p-3.5 rounded-xl border-2 transition-all duration-200 flex items-start gap-3 ${style}`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                            revealed && isCorrect
                              ? "border-green-400 bg-green-400 text-white"
                              : revealed && isChosen && !isCorrect
                              ? "border-red-400 bg-red-400 text-white"
                              : isChosen
                              ? "border-yellow-400 bg-yellow-400 text-purple-900"
                              : "border-white/40 text-white/50"
                          }`}
                        >
                          {revealed && isCorrect ? "✓"
                           : revealed && isChosen && !isCorrect ? "✗"
                           : String.fromCharCode(65 + i)}
                        </div>
                        <span className="text-sm leading-snug font-medium">{option.text}</span>
                      </button>
                    );
                  })}
                </div>

                {answerSubmitted && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`mt-4 p-3.5 rounded-xl border ${
                      answeredCorrectly
                        ? "bg-green-500/20 border-green-400/40"
                        : "bg-orange-500/20 border-orange-400/40"
                    }`}
                  >
                    <div className={`text-xs font-semibold mb-1 ${answeredCorrectly ? "text-green-300" : "text-orange-300"}`}>
                      {answeredCorrectly ? "✅ Correct!" : "💡 Not quite — here's why:"}
                    </div>
                    <p className="text-white text-sm leading-relaxed">
                      {answeredCorrectly
                        ? EXPLANATION_QUESTION.correctFeedback
                        : EXPLANATION_QUESTION.wrongFeedback}
                    </p>
                  </motion.div>
                )}
              </div>

              {!answerSubmitted ? (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={selectedAnswer === null}
                  className={`w-full py-4 rounded-2xl font-black text-lg transition-all duration-200 min-touch ${
                    selectedAnswer !== null
                      ? "bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95"
                      : "bg-white/10 text-white/30 cursor-not-allowed"
                  }`}
                >
                  Submit Answer
                </button>
              ) : (
                <motion.button
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={handleSeeResults}
                  className="w-full py-4 rounded-2xl font-black text-lg bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95 transition-all min-touch"
                >
                  See My Score →
                </motion.button>
              )}
            </motion.div>
          )}

          {/* ══ Step 3: Results ══════════════════════════════════════════════ */}
          {step === "result" && result && score && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4 pb-4"
            >
              <div className="text-center pt-2">
                <h1 className="text-white text-2xl font-black">Simulation Results</h1>
                <p className="text-purple-300 text-xs mt-1">Fictional educational simulation only</p>
              </div>

              {/* ── Return banner ── */}
              <div className={`rounded-2xl p-5 bg-gradient-to-br ${result.event.color} text-white`}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl">{result.event.icon}</span>
                  <div>
                    <div className="font-black text-lg">{result.event.name}</div>
                    <div className="text-white/80 text-xs">{result.event.description}</div>
                  </div>
                </div>

                {/* Return comparison */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-black/20 rounded-xl p-3">
                    <div className="text-white/60 text-xs font-semibold mb-1 uppercase tracking-wide">
                      {PRESET_ICONS[result.preset]} Your Portfolio
                    </div>
                    <div className={`text-3xl font-black ${result.totalReturn >= 0 ? "text-green-200" : "text-red-200"}`}>
                      {result.totalReturn >= 0 ? "+" : ""}{result.totalReturn.toFixed(2)}%
                    </div>
                    <div className="text-white/40 text-xs mt-1">{result.preset} strategy</div>
                  </div>
                  <div className="bg-black/20 rounded-xl p-3">
                    <div className="text-white/60 text-xs font-semibold mb-1 uppercase tracking-wide">
                      📊 Benchmark
                    </div>
                    <div className={`text-3xl font-black ${result.benchmarkReturn >= 0 ? "text-green-200" : "text-red-200"}`}>
                      {result.benchmarkReturn >= 0 ? "+" : ""}{result.benchmarkReturn.toFixed(2)}%
                    </div>
                    <div className="text-white/40 text-xs mt-1">60% stocks / 40% bonds</div>
                  </div>
                </div>

                {/* Beat / missed benchmark */}
                <div className={`mt-3 text-center text-xs font-bold py-1.5 rounded-lg ${
                  result.totalReturn >= result.benchmarkReturn
                    ? "bg-green-500/25 text-green-200"
                    : "bg-red-500/25 text-red-200"
                }`}>
                  {result.totalReturn >= result.benchmarkReturn
                    ? `✅ Beat benchmark by ${(result.totalReturn - result.benchmarkReturn).toFixed(2)}%`
                    : `⚠️ Trailed benchmark by ${(result.benchmarkReturn - result.totalReturn).toFixed(2)}%`}
                </div>
              </div>

              {/* ── Portfolio profile: risk + diversification ── */}
              <div className="bg-white rounded-2xl p-4">
                <div className="text-gray-500 text-xs font-semibold mb-3 uppercase tracking-wide">
                  Portfolio Profile
                </div>
                <div className="flex gap-4">
                  <MetricGauge
                    label="Risk Score"
                    icon="⚡"
                    value={result.riskScore}
                    lowLabel="Low risk"
                    highLabel="High risk"
                    colorFn={(v) =>
                      v >= 70 ? "bg-red-500"
                      : v >= 50 ? "bg-orange-400"
                      : v >= 30 ? "bg-yellow-400"
                      : "bg-green-500"
                    }
                  />
                  <MetricGauge
                    label="Diversification"
                    icon="🎯"
                    value={result.diversification}
                    lowLabel="Concentrated"
                    highLabel="Well spread"
                    colorFn={(v) =>
                      v >= 70 ? "bg-emerald-500"
                      : v >= 50 ? "bg-green-400"
                      : v >= 35 ? "bg-yellow-400"
                      : "bg-red-400"
                    }
                  />
                </div>
                <p className="text-gray-400 text-xs mt-3 leading-relaxed">
                  Risk Score measures how volatile your portfolio mix is (0 = very safe, 100 = very risky). Diversification measures how well spread your assets are (100 = best).
                </p>
              </div>

              {/* ── Calculation table ── */}
              <div className="bg-white rounded-2xl p-4">
                <div className="text-gray-500 text-xs font-semibold mb-3 uppercase tracking-wide">
                  How it was calculated
                </div>
                <div className="flex text-xs text-gray-400 font-semibold mb-2 px-1">
                  <div className="w-14 text-right mr-2">Asset</div>
                  <div className="flex-1">Allocation</div>
                  <div className="w-8 mr-2">Wt.</div>
                  <div className="w-14 text-right mr-2">Event</div>
                  <div className="w-16 text-right">Result</div>
                </div>
                <div className="space-y-2">
                  {result.lines.map((line) => {
                    const color = ASSET_COLORS[line.asset as keyof typeof ASSET_COLORS] ?? "bg-gray-400";
                    return (
                      <div key={line.asset} className="flex items-center">
                        <div className="w-14 text-right mr-2 text-xs text-gray-500 font-medium shrink-0">{line.asset}</div>
                        <div className="flex-1 h-3.5 bg-gray-100 rounded-full overflow-hidden mr-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${line.weight * 100}%` }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            className={`h-full ${color} rounded-full`}
                          />
                        </div>
                        <div className="w-8 text-xs font-bold text-gray-700 shrink-0 mr-2">
                          {(line.weight * 100).toFixed(0)}%
                        </div>
                        <div className={`w-14 text-xs font-bold shrink-0 mr-2 text-right ${
                          line.returnPct > 0 ? "text-green-600" : line.returnPct < 0 ? "text-red-500" : "text-gray-400"
                        }`}>
                          {line.returnPct > 0 ? "+" : ""}{line.returnPct}%
                        </div>
                        <div className={`w-16 text-xs font-black text-right shrink-0 ${
                          line.contribution > 0 ? "text-green-600" : line.contribution < 0 ? "text-red-500" : "text-gray-400"
                        }`}>
                          {line.contribution >= 0 ? "+" : ""}{line.contribution.toFixed(2)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <div className="text-gray-500 text-xs font-semibold">Total Return</div>
                  <div className={`text-xl font-black ${result.totalReturn >= 0 ? "text-green-600" : "text-red-500"}`}>
                    {result.totalReturn >= 0 ? "+" : ""}{result.totalReturn.toFixed(2)}%
                  </div>
                </div>
                <p className="text-gray-400 text-xs mt-2">
                  Formula: each asset's weight × its return = contribution. Sum all contributions = total return.
                </p>
              </div>

              {/* ── Decision Quality Score ── */}
              <div className="bg-white rounded-2xl p-4">
                <div className="text-gray-500 text-xs font-semibold mb-1 uppercase tracking-wide">
                  Decision Quality Score
                </div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className={`text-5xl font-black ${score.gradeColor}`}>{score.total}</div>
                    <div className="text-gray-400 text-xs mt-0.5">out of 100</div>
                  </div>
                  <div className="text-right max-w-[55%]">
                    <div className={`text-sm font-black leading-snug ${score.gradeColor}`}>{score.grade}</div>
                    <div className="text-gray-400 text-xs mt-1">Scored on strategy, not just returns</div>
                  </div>
                </div>

                <div className="space-y-4 border-t border-gray-100 pt-4">
                  <ScoreBar label="Diversification" icon="🎯" points={score.diversification.points} max={score.diversification.max} feedback={score.diversification.feedback} />
                  <ScoreBar label="Risk Control"    icon="🛡️" points={score.riskControl.points}     max={score.riskControl.max}     feedback={score.riskControl.feedback}     />
                  <ScoreBar label="Outcome"         icon="📈" points={score.outcome.points}          max={score.outcome.max}          feedback={score.outcome.feedback}          />
                  <ScoreBar label="Explanation"     icon="💡" points={score.explanation.points}      max={score.explanation.max}      feedback={score.explanation.feedback}      />
                </div>
              </div>

              {/* ── Lesson ── */}
              <div className="bg-yellow-400/15 rounded-2xl p-4 border border-yellow-400/30">
                <div className="text-yellow-300 text-xs font-semibold mb-2 uppercase tracking-wide">
                  💡 Lesson Learned
                </div>
                <p className="text-white text-sm leading-relaxed">{result.lesson}</p>
              </div>

              {/* CTA → reflection */}
              <div className="space-y-3 pt-1">
                <button
                  onClick={() => setStep("reflect")}
                  className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-lg text-purple-900 shadow-lg active:scale-95 transition-all min-touch"
                >
                  Reflect & Finish →
                </button>
                <button
                  onClick={handleReset}
                  className="w-full py-3 bg-white/10 rounded-2xl font-bold text-white border border-white/20 active:bg-white/20 transition-all min-touch"
                >
                  🔁 Try Again
                </button>
                <button
                  onClick={() => navigateTo("kingdom")}
                  className="w-full py-3 bg-white/5 rounded-2xl font-bold text-white/60 border border-white/10 active:bg-white/10 transition-all min-touch"
                >
                  🗺️ Back to Kingdom Map
                </button>
              </div>
            </motion.div>
          )}

          {/* ══ Step 4: Reflection ═══════════════════════════════════════════ */}
          {step === "reflect" && result && score && (
            <motion.div
              key="reflect"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="space-y-5"
            >
              <div className="text-center pt-2">
                <div className="text-4xl mb-2">🪞</div>
                <h1 className="text-white text-2xl font-black">Reflect</h1>
                <p className="text-purple-300 text-sm mt-1">
                  The best investors learn from every simulation.
                </p>
              </div>

              {/* Score recap pill */}
              <div className="bg-white/10 rounded-2xl p-4 border border-white/20 flex items-center gap-4">
                <div className={`text-4xl font-black ${score.gradeColor}`}>{score.total}</div>
                <div>
                  <div className={`font-black text-sm ${score.gradeColor}`}>{score.grade}</div>
                  <div className="text-purple-300 text-xs mt-0.5">
                    {PRESET_ICONS[result.preset]} {result.preset} · {result.event.icon} {result.event.name}
                  </div>
                  <div className="text-purple-200 text-xs mt-0.5">
                    Your return: <span className={result.totalReturn >= 0 ? "text-green-300 font-bold" : "text-red-300 font-bold"}>
                      {result.totalReturn >= 0 ? "+" : ""}{result.totalReturn.toFixed(2)}%
                    </span>
                    {" · "}Benchmark: <span className={result.benchmarkReturn >= 0 ? "text-green-300 font-bold" : "text-red-300 font-bold"}>
                      {result.benchmarkReturn >= 0 ? "+" : ""}{result.benchmarkReturn.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Reflection question */}
              <div className="bg-white/10 rounded-2xl p-5 border border-white/20">
                <p className="text-white font-bold text-lg leading-snug mb-4">
                  💬 {REFLECTION_QUESTION}
                </p>

                {!reflectDone ? (
                  <>
                    <textarea
                      value={reflection}
                      onChange={(e) => setReflection(e.target.value)}
                      placeholder="e.g. I'd choose more bonds next time because the rate hike hit stocks hard…"
                      rows={5}
                      className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-white text-sm placeholder-white/30 resize-none focus:outline-none focus:ring-2 focus:ring-yellow-400/50 leading-relaxed"
                    />
                    <p className="text-purple-400 text-xs mt-2">
                      There's no right or wrong answer — this is your personal learning moment.
                    </p>
                  </>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="bg-white/10 border border-green-400/30 rounded-xl p-4 mb-3">
                      <div className="text-green-300 text-xs font-bold mb-2">✅ Your reflection:</div>
                      <p className="text-white text-sm leading-relaxed italic">"{reflection}"</p>
                    </div>
                    <div className="bg-yellow-400/15 border border-yellow-400/30 rounded-xl p-4">
                      <p className="text-white text-sm leading-relaxed">
                        🌟 Great thinking! Writing down what you'd change is exactly what real fund managers do after every review period. Keep building that habit!
                      </p>
                    </div>
                  </motion.div>
                )}
              </div>

              {!reflectDone ? (
                <button
                  onClick={() => reflection.trim() && setReflectDone(true)}
                  disabled={!reflection.trim()}
                  className={`w-full py-4 rounded-2xl font-black text-lg transition-all duration-200 min-touch ${
                    reflection.trim()
                      ? "bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95"
                      : "bg-white/10 text-white/30 cursor-not-allowed"
                  }`}
                >
                  Save Reflection →
                </button>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  <button
                    onClick={handleReset}
                    className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-lg text-purple-900 shadow-lg active:scale-95 transition-all min-touch"
                  >
                    🔁 Try Another Combo
                  </button>
                  <button
                    onClick={() => navigateTo("kingdom")}
                    className="w-full py-3 bg-white/10 rounded-2xl font-bold text-white border border-white/20 active:bg-white/20 transition-all min-touch"
                  >
                    🗺️ Back to Kingdom Map
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
