import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGame } from "../context/GameContext";
import type { BossBattleReward } from "../context/GameContext";
import { BossBattleScene as DialogueBossBattle } from "../components/BossBattleScene";

// ── Boss Battle Questions ──────────────────────────────────────────────────────

interface BossQuestion {
  id: number;
  theme: string;
  scenario: string;
  options: { text: string; isCorrect: boolean }[];
  explanation: string;
}

const BOSS_QUESTIONS: BossQuestion[] = [
  {
    id: 1,
    theme: "Needs vs. Wants",
    scenario:
      "The Impulse Monster waves a shiny $40 gaming skin at you. You have $40 saved for your school trip next week. What do you do?",
    options: [
      { text: "Grab it! I can find more money somehow 💸", isCorrect: false },
      { text: "Walk away — my school trip is a real goal, not an impulse! ✊", isCorrect: true },
      { text: "Buy half a skin? Sure, why not", isCorrect: false },
      { text: "Ask friends to chip in for the skin", isCorrect: false },
    ],
    explanation:
      "Your school trip is a planned goal. The skin is an impulse. Goals always beat impulses — that's how you defeat the Impulse Monster! 🎉",
  },
  {
    id: 2,
    theme: "Smart Saving",
    scenario:
      "The Impulse Monster whispers: 'Buy a $5 snack every school day instead of packing lunch!' There are 180 school days in a year. How much extra would that cost?",
    options: [
      { text: "About $25 — hardly anything", isCorrect: false },
      { text: "About $90 — not a big deal", isCorrect: false },
      { text: "$900 — enough for a new laptop! 💻", isCorrect: true },
      { text: "Exactly $50 in total", isCorrect: false },
    ],
    explanation:
      "$5 × 180 days = $900! Small daily spends add up to huge amounts over time. Packing lunch saves you real money — and defeats the Impulse Monster's sneaky math trick! 🧮",
  },
  {
    id: 3,
    theme: "Avoiding Bad Debt",
    scenario:
      "The Impulse Monster shows you a 'Buy Now, Pay Later' deal on headphones you don't need. The ad reads: 'No payments for 3 months!' What do you do?",
    options: [
      { text: "Sign up — free headphones for 3 months! 🎧", isCorrect: false },
      { text: "Skip it — debt for things I don't need creates stress later 💪", isCorrect: true },
      { text: "Buy them — I'll pay it off easily when the time comes", isCorrect: false },
      { text: "Ask my parents to take the deal for me", isCorrect: false },
    ],
    explanation:
      "'Pay later' always means 'pay eventually' — usually with extra stress! Borrowing money for non-essentials is exactly how the Impulse Monster wins. You beat it by saying NO! 🏆",
  },
];

// ── Sub-components ─────────────────────────────────────────────────────────────

function BossHealthBar({ remaining, total }: { remaining: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-red-300 font-bold shrink-0">Boss HP</span>
      <div className="flex gap-1.5 flex-1 justify-center">
        {Array.from({ length: total }).map((_, i) => (
          <motion.div
            key={i}
            animate={i < remaining ? { scale: [1, 1.15, 1] } : { scale: 0.8, opacity: 0.35 }}
            transition={{ duration: 0.4 }}
            className={`h-4 flex-1 rounded-full transition-colors ${
              i < remaining ? "bg-red-400" : "bg-white/15"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function PlayerPowerBar({ correct, total }: { correct: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-yellow-300 font-bold shrink-0">Power</span>
      <div className="flex gap-1.5 flex-1 justify-center">
        {Array.from({ length: total }).map((_, i) => (
          <motion.div
            key={i}
            initial={false}
            animate={i < correct ? { scale: [1, 1.3, 1] } : {}}
            className={`h-4 flex-1 rounded-full transition-colors ${
              i < correct ? "bg-yellow-400" : "bg-white/15"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

type BossStep = "intro" | "battle" | "victory" | "defeat";

export function BossBattleScreen() {
  const { state, navigateTo, completeBossBattle, isBossDefeated, completeBossBattleDialogue } = useGame();

  const useDialogueMode = state.activeBossRounds && state.activeBossRounds.length > 0;

  const [step, setStep] = useState<BossStep>("intro");
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [reward, setReward] = useState<BossBattleReward | null>(null);

  const alreadyDefeated = isBossDefeated("impulse-monster");
  const correctCount = answers.filter(Boolean).length;
  const bossHp = BOSS_QUESTIONS.length - correctCount;

  const question = BOSS_QUESTIONS[currentQ];

  const handleAnswer = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    setShowFeedback(true);
  };

  const handleNext = () => {
    const isCorrect = question.options[selectedOption!].isCorrect;
    const newAnswers = [...answers, isCorrect];
    setAnswers(newAnswers);
    setSelectedOption(null);
    setShowFeedback(false);

    if (currentQ + 1 >= BOSS_QUESTIONS.length) {
      const won = newAnswers.filter(Boolean).length >= 2;
      if (won) {
        const r = completeBossBattle(true);
        setReward(r);
        setStep("victory");
      } else {
        setStep("defeat");
      }
    } else {
      setCurrentQ((q) => q + 1);
    }
  };

  const handleRetry = () => {
    setStep("intro");
    setCurrentQ(0);
    setAnswers([]);
    setSelectedOption(null);
    setShowFeedback(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-900 via-purple-900 to-indigo-900 flex flex-col">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 py-2 pt-safe sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button
            onClick={() => navigateTo("kingdom")}
            className="text-purple-300 text-sm py-2 pr-4 min-touch flex items-center"
          >
            ← Kingdom
          </button>
          <div className="text-white font-bold text-sm">⚔️ Boss Battle</div>
          <div className="w-16" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 pb-safe">
          {useDialogueMode ? (
            <DialogueBossBattle
              bossId={state.activeBossId ?? "impulse-monster"}
              rounds={state.activeBossRounds!}
              onComplete={(results) => {
                const r = completeBossBattleDialogue(results);
                if (r) {
                  setReward(r);
                  setStep("victory");
                } else if (results.bossHp > 0) {
                  setStep("defeat");
                } else {
                  navigateTo("kingdom");
                }
              }}
              playerEmoji={state.player.avatar?.emoji}
            />
          ) : (
          <AnimatePresence mode="wait">

            {/* ── INTRO ──────────────────────────────────────────────────────── */}
            {step === "intro" && (
              <motion.div
                key="intro"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex flex-col gap-5"
              >
                {/* Boss reveal card */}
                <div className="bg-gradient-to-br from-rose-500/30 to-orange-500/20 border-2 border-rose-400/40 rounded-3xl p-6 text-center">
                  <motion.div
                    animate={{ rotate: [-4, 4, -4], scale: [1, 1.08, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="text-8xl mb-3 select-none"
                  >
                    👾
                  </motion.div>
                  <h2 className="text-white text-2xl font-black leading-tight mb-2">
                    The Impulse Monster
                  </h2>
                  <div className="inline-block bg-rose-500/30 border border-rose-400/40 rounded-full px-3 py-1 text-rose-200 text-xs font-bold mb-3">
                    ⚠️ BOSS BATTLE
                  </div>
                  <p className="text-rose-100 text-base leading-relaxed">
                    The Impulse Monster is <strong>attacking Budget Village!</strong> It tempts people into spending before thinking, buying things they don't need, and forgetting their savings goals.
                  </p>
                  <p className="text-yellow-300 font-bold mt-3">
                    Defeat it by making 3 smart money choices! 💪
                  </p>
                </div>

                {/* Rules card */}
                <div className="bg-white/10 border border-white/20 rounded-2xl p-4 space-y-3">
                  <div className="text-white font-bold text-sm">How to Win:</div>
                  {[
                    { icon: "❓", text: "Answer 3 rapid-fire money questions" },
                    { icon: "✅", text: "Get at least 2 correct to defeat the boss" },
                    { icon: "🏆", text: "Win: +50 XP, +30 Coins & Emergency Shield!" },
                    { icon: "🔄", text: "Miss 2+? No worries — you can always retry!" },
                  ].map(({ icon, text }) => (
                    <div key={text} className="flex items-start gap-2 text-sm">
                      <span className="text-base shrink-0 select-none">{icon}</span>
                      <span className="text-purple-100">{text}</span>
                    </div>
                  ))}
                </div>

                {alreadyDefeated && (
                  <div className="bg-green-500/20 border border-green-400/30 rounded-2xl p-3 text-center text-green-200 text-sm font-bold">
                    ✅ You've already defeated this boss! Replay for fun.
                  </div>
                )}

                <button
                  onClick={() => setStep("battle")}
                  className="w-full py-4 bg-gradient-to-r from-rose-500 to-orange-500 rounded-2xl font-black text-lg text-white shadow-lg active:scale-95 transition-all min-touch"
                >
                  ⚔️ Fight the Impulse Monster!
                </button>
              </motion.div>
            )}

            {/* ── BATTLE ─────────────────────────────────────────────────────── */}
            {step === "battle" && (
              <motion.div
                key={`battle-${currentQ}`}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                className="flex flex-col gap-4"
              >
                {/* Boss status */}
                <div className="bg-black/30 border border-white/10 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <motion.span
                        animate={{ rotate: [-5, 5, -5] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                        className="text-3xl select-none"
                      >
                        👾
                      </motion.span>
                      <span className="text-white font-bold text-sm">Impulse Monster</span>
                    </div>
                    <span className="text-purple-300 text-xs font-medium">
                      Question {currentQ + 1} / {BOSS_QUESTIONS.length}
                    </span>
                  </div>
                  <BossHealthBar remaining={bossHp} total={BOSS_QUESTIONS.length} />
                  <PlayerPowerBar correct={correctCount} total={BOSS_QUESTIONS.length} />
                </div>

                {/* Theme badge */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-purple-300 border border-purple-400/30 rounded-full px-2.5 py-1 bg-purple-500/10">
                    {question.theme}
                  </span>
                </div>

                {/* Question */}
                <div className="bg-white/10 border border-white/20 rounded-2xl p-4">
                  <p className="text-white text-base font-medium leading-relaxed">{question.scenario}</p>
                </div>

                {/* Options */}
                <div className="space-y-2.5">
                  {question.options.map((opt, i) => {
                    let style = "bg-white/10 border-white/20 text-white";
                    if (showFeedback && selectedOption === i) {
                      style = opt.isCorrect
                        ? "bg-green-500/30 border-green-400 text-white"
                        : "bg-red-500/30 border-red-400 text-white";
                    } else if (showFeedback && opt.isCorrect) {
                      style = "bg-green-500/20 border-green-400/60 text-green-200";
                    } else if (selectedOption === i) {
                      style = "bg-white/25 border-yellow-400 text-white";
                    }

                    return (
                      <motion.button
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        onClick={() => handleAnswer(i)}
                        disabled={showFeedback}
                        className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-150 min-touch ${style} ${!showFeedback ? "active:bg-white/20" : ""}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-bold text-xs shrink-0 ${
                            showFeedback && opt.isCorrect
                              ? "border-green-400 bg-green-400 text-white"
                              : showFeedback && selectedOption === i && !opt.isCorrect
                              ? "border-red-400 bg-red-400 text-white"
                              : "border-white/40 text-white/60"
                          }`}>
                            {showFeedback && opt.isCorrect ? "✓" : showFeedback && selectedOption === i && !opt.isCorrect ? "✗" : String.fromCharCode(65 + i)}
                          </div>
                          <span className="text-sm leading-snug font-medium">{opt.text}</span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Feedback + Next */}
                <AnimatePresence>
                  {showFeedback && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3"
                    >
                      <div className={`rounded-2xl p-4 border ${
                        question.options[selectedOption!].isCorrect
                          ? "bg-green-500/20 border-green-400/30"
                          : "bg-orange-500/20 border-orange-400/30"
                      }`}>
                        <div className="font-bold text-white mb-1">
                          {question.options[selectedOption!].isCorrect ? "⚡ Nice hit! You weakened the monster!" : "😅 The monster dodged — but you're still in it!"}
                        </div>
                        <p className="text-sm text-purple-100 leading-relaxed">{question.explanation}</p>
                      </div>

                      <button
                        onClick={handleNext}
                        className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-purple-900 active:scale-95 transition-all min-touch"
                      >
                        {currentQ + 1 < BOSS_QUESTIONS.length ? "Next Attack! →" : "See Results! →"}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {/* ── VICTORY ────────────────────────────────────────────────────── */}
            {step === "victory" && (
              <motion.div
                key="victory"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 18 }}
                className="flex flex-col gap-4"
              >
                {/* Victory banner */}
                <div className="bg-gradient-to-br from-yellow-400 to-amber-500 rounded-3xl p-6 text-center shadow-2xl">
                  <motion.div
                    animate={{ rotate: [0, -10, 10, -10, 0], scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.8, delay: 0.1 }}
                    className="text-7xl mb-3 select-none"
                  >
                    🏆
                  </motion.div>
                  <h2 className="text-purple-900 text-3xl font-black">YOU WON!</h2>
                  <p className="text-purple-800 font-bold mt-1">The Impulse Monster is defeated!</p>
                  <p className="text-purple-700 text-sm mt-1">
                    {correctCount}/3 correct — Smart money thinking wins every time! 💪
                  </p>
                </div>

                {/* Score summary */}
                <div className="flex gap-2">
                  {BOSS_QUESTIONS.map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.3 + i * 0.1, type: "spring" }}
                      className={`flex-1 h-10 rounded-xl flex items-center justify-center font-bold text-base ${
                        answers[i] ? "bg-green-500 text-white" : "bg-red-400/60 text-white"
                      }`}
                    >
                      {answers[i] ? "✓" : "✗"}
                    </motion.div>
                  ))}
                </div>

                {/* Rewards */}
                <div className="bg-white/10 border border-white/20 rounded-2xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/10 text-purple-200 text-xs font-semibold uppercase tracking-wide">
                    🎁 Victory Rewards
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex gap-3 flex-wrap">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.5, type: "spring" }}
                        className="flex items-center gap-2 bg-yellow-400/20 border border-yellow-400/30 rounded-2xl px-4 py-3"
                      >
                        <span className="text-2xl select-none">✨</span>
                        <div>
                          <div className="font-black text-2xl text-yellow-300">+50</div>
                          <div className="text-xs text-purple-300">XP</div>
                        </div>
                      </motion.div>
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.6, type: "spring" }}
                        className="flex items-center gap-2 bg-amber-400/20 border border-amber-400/30 rounded-2xl px-4 py-3"
                      >
                        <span className="text-2xl select-none">🪙</span>
                        <div>
                          <div className="font-black text-2xl text-amber-300">+30</div>
                          <div className="text-xs text-purple-300">Coins</div>
                        </div>
                      </motion.div>
                    </div>

                    {/* Emergency Shield */}
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.7, type: "spring" }}
                      className="flex items-center gap-3 bg-blue-500/20 border border-blue-400/30 rounded-2xl p-3"
                    >
                      <motion.span
                        animate={{ rotate: [0, -8, 8, -8, 0] }}
                        transition={{ duration: 0.5, delay: 1 }}
                        className="text-3xl select-none"
                      >
                        🛡️
                      </motion.span>
                      <div>
                        <div className="text-blue-200 text-xs font-bold uppercase tracking-wide">🏗️ Building Unlocked!</div>
                        <div className="text-white font-bold">Emergency Shield</div>
                        <div className="text-blue-300 text-xs">Added to Budget Village!</div>
                      </div>
                    </motion.div>

                    {/* Investment Island */}
                    {(reward?.unlockedInvestmentIsland) && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.85, type: "spring" }}
                        className="flex items-center gap-3 bg-cyan-500/20 border border-cyan-400/30 rounded-2xl p-3"
                      >
                        <span className="text-3xl select-none">🏝️</span>
                        <div>
                          <div className="text-cyan-200 text-xs font-bold uppercase tracking-wide">🌍 World Unlocked!</div>
                          <div className="text-white font-bold">Investment Island</div>
                          <div className="text-cyan-300 text-xs">Your next adventure awaits!</div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Monster defeated tombstone */}
                <div className="bg-rose-500/10 border border-rose-400/20 rounded-2xl p-3 flex items-center gap-3">
                  <span className="text-3xl opacity-50 select-none">👾</span>
                  <div>
                    <div className="text-rose-300 font-bold text-sm">Impulse Monster: DEFEATED</div>
                    <div className="text-rose-400 text-xs">It will think twice before attacking Budget Village again!</div>
                  </div>
                </div>

                <button
                  onClick={() => navigateTo("kingdom")}
                  className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-lg text-purple-900 shadow-lg active:scale-95 transition-all min-touch"
                >
                  🗺️ Return to Kingdom Map
                </button>
              </motion.div>
            )}

            {/* ── DEFEAT ─────────────────────────────────────────────────────── */}
            {step === "defeat" && (
              <motion.div
                key="defeat"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                className="flex flex-col gap-4"
              >
                {/* Supportive message */}
                <div className="bg-gradient-to-br from-orange-500/30 to-amber-500/20 border-2 border-orange-400/40 rounded-3xl p-6 text-center">
                  <div className="text-7xl mb-3 select-none">🌱</div>
                  <h2 className="text-white text-2xl font-black">Keep Growing!</h2>
                  <p className="text-orange-100 mt-2 leading-relaxed">
                    You got {correctCount}/3 — the Impulse Monster held on this time.{" "}
                    <strong>That's totally okay.</strong> Every attempt teaches you something new!
                  </p>
                </div>

                {/* Score summary */}
                <div className="flex gap-2">
                  {BOSS_QUESTIONS.map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.15 + i * 0.1, type: "spring" }}
                      className={`flex-1 h-10 rounded-xl flex items-center justify-center font-bold text-base ${
                        answers[i] ? "bg-green-500 text-white" : "bg-white/15 text-white/50"
                      }`}
                    >
                      {answers[i] ? "✓" : "○"}
                    </motion.div>
                  ))}
                </div>

                {/* Learning recap */}
                <div className="bg-white/10 border border-white/20 rounded-2xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/10 text-purple-200 text-xs font-semibold uppercase tracking-wide">
                    💡 Remember This
                  </div>
                  <div className="p-4 space-y-3">
                    {BOSS_QUESTIONS.map((q, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <span className={`text-base shrink-0 select-none mt-0.5 ${answers[i] ? "opacity-40" : ""}`}>
                          {answers[i] ? "✅" : "💡"}
                        </span>
                        <div>
                          <div className="text-purple-200 text-xs font-bold">{q.theme}</div>
                          {!answers[i] && (
                            <p className="text-white text-sm leading-snug mt-0.5">{q.explanation}</p>
                          )}
                          {answers[i] && (
                            <p className="text-white/50 text-xs mt-0.5">You got this one right! ✓</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="text-center text-purple-300 text-sm px-2">
                  Learning takes practice. Even real money experts had to learn these lessons.{" "}
                  <span className="font-bold text-white">Try again — you've got this! 💪</span>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={handleRetry}
                    className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-lg text-purple-900 shadow-lg active:scale-95 transition-all min-touch"
                  >
                    🔄 Try Again
                  </button>
                  <button
                    onClick={() => navigateTo("kingdom")}
                    className="w-full py-3 bg-white/10 rounded-2xl font-bold text-white border border-white/20 active:bg-white/20 transition-all min-touch"
                  >
                    🗺️ Back to Kingdom Map
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}
