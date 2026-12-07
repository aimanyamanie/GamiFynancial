import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGame } from "../context/GameContext";
import { SwipeDecisionCard } from "../components/SwipeDecisionCard";
import { TUTORIAL_CARDS } from "../data/tutorialCards";
import { adaptSwipeForAgeBand } from "../services/decisionOutcomeEngine";
import { prefersReducedMotion } from "../services/userPreferences";
import { getBuilding } from "../data/kingdomBuildings";
import { getAdvisor } from "../data/advisors";
import { getRoyalAdvisor } from "../data/royalAdvisor";
import { speakAsAdvisor } from "../services/voice";

/**
 * v3 Task C — onboarding tutorial.
 *
 * State machine driven by `state.player.onboardingStep`:
 *   0 → Welcome / Magnus intro
 *   1 → Swipe card #1 (tutorial-letter)
 *   2 → Swipe card #2 (tutorial-spare-coin)
 *   3 → First build (Market Stall — starter grant if needed)
 *   4 → First advisor pack (Compound Carl, auto-equipped)
 *   5 → Goal screen → completeTutorial → dashboard
 *
 * Each panel calls exactly one of the four tutorial context actions
 * (`advanceTutorialStep`, `tutorialBuyMarketStall`, `tutorialClaimAdvisor`,
 * `completeTutorial`). Tutorial cards never go through `submitSwipeDecision`
 * so they cannot leak into `seenEventIds`, news cadence, or strategy scoring.
 */
export function TutorialScreen() {
  const {
    state,
    advanceTutorialStep,
    tutorialBuyMarketStall,
    tutorialClaimAdvisor,
    completeTutorial,
  } = useGame();
  const { player } = state;
  const step = player.onboardingStep;
  const band = player.ageBand ?? "14-17";
  const reduced = prefersReducedMotion();
  const advisor = getRoyalAdvisor(player.royalAdvisorId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 text-white">
      <div className="max-w-md mx-auto px-4 py-6 min-h-screen flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="text-purple-300 text-[10px] font-black uppercase tracking-widest">
            Tutorial · Step {Math.min(step + 1, 6)} of 6
          </div>
          <div className="flex gap-1">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                className={`h-1.5 w-6 rounded-full ${
                  i <= step ? "bg-amber-300" : "bg-white/10"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <WelcomePanel
                key="welcome"
                reduced={reduced}
                advisor={advisor}
                onContinue={advanceTutorialStep}
              />
            )}
            {(step === 1 || step === 2) && (
              <TutorialCardPanel
                key={`card-${step}`}
                cardIndex={(step - 1) as 0 | 1}
                band={band}
                advisor={advisor}
                onComplete={advanceTutorialStep}
              />
            )}
            {step === 3 && (
              <FirstBuildPanel
                key="build"
                band={band}
                reduced={reduced}
                onBuild={tutorialBuyMarketStall}
              />
            )}
            {step === 4 && (
              <FirstAdvisorPanel
                key="advisor"
                reduced={reduced}
                onClaim={tutorialClaimAdvisor}
              />
            )}
            {step >= 5 && (
              <GoalPanel
                key="goal"
                reduced={reduced}
                onFinish={completeTutorial}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ─── Panels ────────────────────────────────────────────────────────────────

function WelcomePanel({
  reduced,
  advisor,
  onContinue,
}: {
  reduced: boolean;
  advisor: import("../data/royalAdvisor").RoyalAdvisor;
  onContinue: () => void;
}) {
  // Revision 12: the advisor greets the player aloud.
  useEffect(() => {
    speakAsAdvisor(
      `Welcome, ruler. I am ${advisor.name}, your Royal Advisor. Two quick swipes, one tiny build, and you'll have your first real coin engine.`,
      advisor.id,
    );
  }, [advisor.id, advisor.name]);
  return (
    <motion.div
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.15 : 0.35 }}
      className="space-y-5 text-center"
    >
      <div className="text-7xl select-none" aria-hidden>
        {advisor.portraitEmoji}
      </div>
      <h1 className="text-2xl font-black">Welcome, ruler.</h1>
      <p className="text-purple-200/90 text-sm leading-relaxed">
        I am <span className="font-bold text-amber-200">{advisor.name}</span>, your
        Royal Advisor. Two quick swipes, one tiny build, and you'll have your
        first real coin engine.
      </p>
      {/* Post-pilot revisions 4 and 6: explain score changes before the first swipe
          shows them, on this welcome screen so it costs no extra tap. */}
      <div className="text-left rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2 text-purple-100 text-[13px] leading-snug">
        <p className="font-bold text-white">Every choice moves your kingdom stats (0 to 100).</p>
        <p>
          Under each choice you'll see what changes, like{" "}
          <span className="text-emerald-300 font-bold">Savings +5</span>.{" "}
          <span className="text-emerald-300 font-bold">Green</span> is better,{" "}
          <span className="text-rose-300 font-bold">red</span> is worse. For Debt and Risk, lower
          is better, so <span className="text-rose-300 font-bold">Debt +5</span> shows red.
        </p>
        <p>Coins 🪙 are different: they're rewards you spend on buildings.</p>
      </div>
      <button
        type="button"
        onClick={onContinue}
        className="mt-2 min-touch w-full rounded-xl bg-amber-400 text-purple-950 font-black text-sm py-3 active:bg-amber-300"
      >
        Begin →
      </button>
    </motion.div>
  );
}

function TutorialCardPanel({
  cardIndex,
  band,
  advisor,
  onComplete,
}: {
  cardIndex: 0 | 1;
  band: "10-13" | "14-17" | "18-20";
  advisor: import("../data/royalAdvisor").RoyalAdvisor;
  onComplete: () => void;
}) {
  const base = TUTORIAL_CARDS[cardIndex];
  const card = adaptSwipeForAgeBand(base, band);

  // SwipeDecisionCard fires its own animation; we advance the tutorial step
  // as soon as either direction is committed. Both choices "succeed" — the
  // tutorial is teaching the gesture, not testing the decision.
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-3"
    >
      <p className="text-center text-purple-200/80 text-[11px] font-bold uppercase tracking-wider">
        {cardIndex === 0 ? "Try a swipe →" : "One more to practice"}
      </p>
      <SwipeDecisionCard event={card} advisor={advisor} onDecide={() => onComplete()} />
      <p className="text-center text-purple-300/70 text-[11px] mt-3">
        Swipe left or right — both choices are valid here.
      </p>
    </motion.div>
  );
}

function FirstBuildPanel({
  band,
  reduced,
  onBuild,
}: {
  band: "10-13" | "14-17" | "18-20";
  reduced: boolean;
  onBuild: () => void;
}) {
  const stall = getBuilding("marketStall");
  return (
    <motion.div
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.15 : 0.35 }}
      className="space-y-5 text-center"
    >
      <div className="text-6xl select-none" aria-hidden>
        🛒
      </div>
      <h1 className="text-2xl font-black">Your first building</h1>
      <p className="text-purple-200/90 text-sm leading-relaxed">
        You start with no coins, so the Royal Treasury gives you{" "}
        <span className="font-bold text-amber-200">🪙 {stall?.tiers[0].cost} coins</span>{" "}
        as a gift. Use them to build a{" "}
        <span className="font-bold text-amber-200">Market Stall</span>, a small
        shop that earns you coins every turn.
      </p>
      <div className="rounded-xl bg-amber-500/10 border border-amber-300/30 p-3 text-left">
        <div className="text-amber-200 text-xs font-black uppercase tracking-wider">
          {stall?.name} · Tier 1
        </div>
        <div className="text-amber-100/90 text-[12px] mt-1">
          {stall?.tiers[0].preview[band]}
        </div>
        <div className="text-amber-100/70 text-[11px] mt-1">
          Cost: 🪙 {stall?.tiers[0].cost}, paid by the gift
        </div>
      </div>
      <button
        type="button"
        onClick={onBuild}
        className="min-touch w-full rounded-xl bg-amber-400 text-purple-950 font-black text-sm py-3 active:bg-amber-300"
      >
        Accept gift &amp; build it
      </button>
    </motion.div>
  );
}

function FirstAdvisorPanel({
  reduced,
  onClaim,
}: {
  reduced: boolean;
  onClaim: () => void;
}) {
  const carl = getAdvisor("compound-carl");
  return (
    <motion.div
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.15 : 0.35 }}
      className="space-y-5 text-center"
    >
      <div className="text-6xl select-none" aria-hidden>
        {carl?.emoji ?? "🎴"}
      </div>
      <h1 className="text-2xl font-black">Your first Council Card</h1>
      <p className="text-purple-200/90 text-sm leading-relaxed">
        Council Cards are money experts you collect. Each one gives your kingdom a
        small bonus while it is equipped, and you can equip two at a time.
      </p>
      <p className="text-purple-300/80 text-xs">
        Open your first Card Pack: {carl?.name ?? "your first card"} joins your
        council, and we equip the card for you.
      </p>
      <button
        type="button"
        onClick={onClaim}
        className="min-touch w-full rounded-xl bg-indigo-400 text-purple-950 font-black text-sm py-3 active:bg-indigo-300"
      >
        Open the pack
      </button>
    </motion.div>
  );
}

function GoalPanel({
  reduced,
  onFinish,
}: {
  reduced: boolean;
  onFinish: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.15 : 0.35 }}
      className="space-y-5 text-center"
    >
      <div className="text-6xl select-none" aria-hidden>
        🏰
      </div>
      <h1 className="text-2xl font-black">Your mission</h1>
      <p className="text-purple-200/90 text-sm leading-relaxed">
        Grow your kingdom. Collect <span className="font-bold">8 buildings</span>,
        collect <span className="font-bold">12 Council Cards</span>, and survive every
        boss the realm throws at you.
      </p>
      <p className="text-purple-300/80 text-xs leading-relaxed">
        The Mission box on the kingdom screen tracks your progress.
      </p>
      <button
        type="button"
        onClick={onFinish}
        className="min-touch w-full rounded-xl bg-emerald-400 text-emerald-950 font-black text-sm py-3 active:bg-emerald-300"
      >
        Enter the kingdom →
      </button>
    </motion.div>
  );
}

// Silence unused-import warning in tooling that doesn't read JSX deeply.
export const __tutorialDeps = { useEffect, useState };
