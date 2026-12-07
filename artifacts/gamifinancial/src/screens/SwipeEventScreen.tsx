import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGame } from "../context/GameContext";
import { SwipeDecisionCard } from "../components/SwipeDecisionCard";
import { AdvisorReaction } from "../components/AdvisorReaction";
import { getArcCard, pickNextSwipeEvent } from "../data/swipeEvents";
import {
  expressionFromDelta,
  getRoyalAdvisor,
  type AdvisorExpression,
} from "../data/royalAdvisor";

export function SwipeEventScreen() {
  const { state, submitSwipeDecision, navigateTo } = useGame();
  const event = state.activeSwipeEvent;
  const player = state.player;
  const advisor = getRoyalAdvisor(player.royalAdvisorId);
  // Local overlay state — chosen direction & reaction text. The 1.2s overlay
  // shows BEFORE the engine's submitSwipeDecision is called, so the player
  // sees the advisor verdict immediately and the consequence screen lands
  // pre-narrated.
  const [pending, setPending] = useState<{
    direction: "left" | "right";
    text: string;
    expression: AdvisorExpression;
  } | null>(null);

  // Compute a peek of the next card (best-effort) for the stack visual.
  const nextEvent = useMemo(() => {
    if (!event) return null;
    if (state.activeArc) {
      const next = getArcCard(state.activeArc.arcId, state.activeArc.nextStep, state.activeArc.branchKey);
      if (next) return next;
    }
    return pickNextSwipeEvent(
      [event.id, ...player.recentEventIds],
      undefined,
      player.seenEventIds,
    );
  }, [event, state.activeArc, player.recentEventIds, player.seenEventIds]);

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900 p-4">
        <div className="text-white text-center">
          <p>No swipe event loaded.</p>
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

  const handleDecide = (direction: "left" | "right") => {
    // Task #28 — pick the chosen advisor's per-card reaction line, falling
    // back through Maeve override → Magnus line → shortLesson so the overlay
    // is never voiceless even while Maeve overrides are still being authored.
    const magnusLine =
      direction === "left" ? event.leftAdvisorReaction : event.rightAdvisorReaction;
    const maeveLine =
      direction === "left" ? event.leftAdvisorReactionMaeve : event.rightAdvisorReactionMaeve;
    const text =
      (advisor.id === "maeve" ? maeveLine ?? magnusLine : magnusLine) ??
      event.shortLesson;
    // Phase 3 — derive the Royal Advisor's expression from the chosen-side
    // base delta. `expressionFromDelta` is a pure function, so the demo
    // route can preview every state with sliders.
    const chosenDelta = direction === "left" ? event.leftOutcome : event.rightOutcome;
    const expression = expressionFromDelta(chosenDelta);
    setPending({ direction, text, expression });
  };

  const handleAdvisorComplete = () => {
    if (!pending) return;
    const dir = pending.direction;
    setPending(null);
    submitSwipeDecision(dir);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between py-3">
          <button
            onClick={() => navigateTo("dashboard")}
            className="text-purple-300 text-sm flex items-center gap-1 min-touch"
          >
            ← Kingdom
          </button>
          <div className="flex items-center gap-2">
            {event.arcId ? (
              <span className="bg-amber-500/30 border border-amber-400/30 rounded-full px-2.5 py-1 text-amber-100 text-[10px] font-bold uppercase tracking-wider">
                📖 Arc {event.arcStep}/3
              </span>
            ) : (
              <span className="bg-purple-500/30 border border-purple-400/30 rounded-full px-2.5 py-1 text-purple-200 text-[10px] font-bold uppercase tracking-wider">
                🃏 Swipe
              </span>
            )}
          </div>
          <div className="text-purple-300 text-xs font-bold">
            Turn {player.turn + 1}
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
            <p className="text-white/70 text-xs mt-1">Drag the card or tap a button</p>
            <p className="text-white/60 text-[11px] mt-0.5">Numbers are kingdom stats out of 100, not coins.</p>
          </motion.div>

          <SwipeDecisionCard
            event={event}
            // Suppress the next-card peek while the advisor reaction
            // overlay is up, otherwise the next card is fully visible
            // behind the overlay and reads as a second prompt — and
            // worse, it leaks the upcoming card before its turn.
            nextEvent={pending ? null : nextEvent}
            advisor={advisor}
            onDecide={handleDecide}
          />
        </div>
      </div>

      {/* Modal overlay for the Royal Advisor reaction. Rendered as a fixed
          layer with a darkened backdrop so the swipe card stack underneath
          is fully obscured during the reading moment. */}
      <AnimatePresence>
        {pending && (
          <motion.div
            key="advisor-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 pt-safe pb-safe"
            // Backdrop is intentionally inert — the player must use the
            // Continue button (or the 12s safety auto-advance) so the
            // reading moment isn't accidentally dismissed by a stray tap.
            role="presentation"
          >
            <div className="w-full max-w-sm">
              <AdvisorReaction
                key="advisor"
                text={pending.text}
                direction={pending.direction}
                expression={pending.expression}
                advisor={advisor}
                onComplete={handleAdvisorComplete}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

