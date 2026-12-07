import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SwipeDecisionCard } from "../components/SwipeDecisionCard";
import { AdvisorReaction } from "../components/AdvisorReaction";
import { getSwipeEventById, getArcCard } from "../data/swipeEvents";
import type { SwipeEvent } from "../types/interactions";

/**
 * Self-contained Phase 1 demo. Bypasses persistence and GameContext entirely
 * so visiting `/demo/phase-1` cannot touch the player's saved game.
 *
 * The deck is intentionally **deterministic** — exactly 5 cards every run,
 * including one full mini-arc on a fixed branch — so reviewers can replay
 * the same flow. arc-first-job's c2/c3 require branchKey="continue", which
 * c1 emits on its RIGHT side, so the demo coerces every c1 swipe to RIGHT.
 */
const DEMO_BRANCH: "right" = "right";

function buildDeck(): SwipeEvent[] {
  const arcEntry = getSwipeEventById("arc-first-job-c1");
  const branchKey = arcEntry?.rightBranchKey;
  const arcC2 = getArcCard("first-job", 2, branchKey);
  const arcC3 = getArcCard("first-job", 3, branchKey);

  const deck: SwipeEvent[] = [];
  const push = (e?: SwipeEvent | null) => {
    if (e) deck.push(e);
  };
  push(getSwipeEventById("swipe-school-allowance-cut")); // 1 — standalone
  push(getSwipeEventById("swipe-job-tip-share"));         // 2 — standalone
  push(arcEntry);                                         // 3 — arc c1
  push(arcC2);                                            // 4 — arc c2
  push(arcC3);                                            // 5 — arc c3
  return deck;
}

export function Phase1DemoScreen() {
  const [deck] = useState<SwipeEvent[]>(buildDeck);
  const [index, setIndex] = useState(0);
  const [pending, setPending] = useState<{
    direction: "left" | "right";
    text: string;
  } | null>(null);
  const [done, setDone] = useState(false);

  const card = deck[index];
  const next = deck[index + 1];

  if (done || !card) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex items-center justify-center p-4">
        <div className="max-w-sm w-full text-center bg-white/5 border border-white/10 rounded-3xl p-6">
          <div className="text-5xl mb-2">🎉</div>
          <h1 className="text-white text-xl font-black">Phase 1 Demo Complete</h1>
          <p className="text-white/70 text-sm mt-2">
            You played the seeded {deck.length}-card swipe deck. Saved game is untouched.
          </p>
          <button
            onClick={() => {
              setIndex(0);
              setDone(false);
            }}
            className="mt-4 w-full py-3 bg-emerald-500/20 border border-emerald-400/30 rounded-2xl text-emerald-200 font-bold text-sm min-touch"
          >
            Replay Demo
          </button>
          <a
            href="/"
            className="mt-2 inline-block w-full py-3 bg-white/10 border border-white/20 rounded-2xl text-white font-bold text-sm min-touch"
          >
            Back to Game
          </a>
        </div>
      </div>
    );
  }

  const handleDecide = (direction: "left" | "right") => {
    // Coerce c1 to the seeded RIGHT branch so c2/c3 always resolve and the
    // arc completes; non-arc cards honor the player's actual swipe.
    const effective: "left" | "right" =
      card.arcId === "first-job" && card.arcStep === 1 ? DEMO_BRANCH : direction;
    const text =
      (effective === "left" ? card.leftAdvisorReaction : card.rightAdvisorReaction) ??
      card.shortLesson;
    setPending({ direction: effective, text });
  };

  const handleComplete = () => {
    if (!pending) return;
    setPending(null);
    if (index + 1 >= deck.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between py-3">
          <a href="/" className="text-purple-300 text-sm min-touch">← Exit Demo</a>
          <span className="bg-amber-500/30 border border-amber-400/30 rounded-full px-2.5 py-1 text-amber-100 text-[10px] font-bold uppercase tracking-wider">
            Phase 1 Demo
          </span>
          <div className="text-purple-300 text-xs font-bold">
            {index + 1} / {deck.length}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-4 pb-safe">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="text-yellow-300 font-black text-sm uppercase tracking-wider">
              👑 Swipe to Decide
            </div>
            <p className="text-white/70 text-xs mt-1">
              {card.arcId ? `Arc card ${card.arcStep}/3` : "Standalone card"}
            </p>
          </motion.div>

          <SwipeDecisionCard event={card} nextEvent={next ?? null} onDecide={handleDecide} />

          <AnimatePresence>
            {pending && (
              <AdvisorReaction
                key="demo-advisor"
                text={pending.text}
                direction={pending.direction}
                onComplete={handleComplete}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
