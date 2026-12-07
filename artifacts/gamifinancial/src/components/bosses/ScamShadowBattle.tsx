/**
 * Phase 5 — Scam Shadow boss mechanic: spot-the-red-flag.
 *
 * Five rounds. Each round shows three offers; exactly one is the scam. The
 * player taps the scam. Correct picks bank a point + show the tell. Wrong
 * picks cost a heart and reveal the actual tell. Win threshold is 60% of
 * rounds correct (3 of 5) AND ending with HP > 0.
 */
import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SCAM_ROUNDS } from "../../data/scamShadowData";
import { SCAM_SHADOW_PLAYER_HP } from "../../config/phase5Tuning";
import { prefersReducedMotion } from "../../services/userPreferences";

interface Props {
  onComplete: (won: boolean, score: number) => void;
}

export function ScamShadowBattle({ onComplete }: Props) {
  const reduced = prefersReducedMotion();
  const [idx, setIdx] = useState(0);
  const [hp, setHp] = useState(SCAM_SHADOW_PLAYER_HP);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; tell: string } | null>(null);
  const finishedRef = useRef(false);

  const round = SCAM_ROUNDS[idx];

  const advance = (justScored: number, justHp: number) => {
    if (finishedRef.current) return;
    const nextIdx = idx + 1;
    if (justHp <= 0) {
      finishedRef.current = true;
      window.setTimeout(() => onComplete(false, justScored), 200);
      return;
    }
    if (nextIdx >= SCAM_ROUNDS.length) {
      finishedRef.current = true;
      const won = justScored >= Math.ceil(SCAM_ROUNDS.length * 0.6);
      window.setTimeout(() => onComplete(won, justScored), 200);
      return;
    }
    setIdx(nextIdx);
    setFeedback(null);
  };

  const tap = (offerId: string) => {
    if (feedback || finishedRef.current) return;
    const offer = round.offers.find((o) => o.id === offerId);
    if (!offer) return;
    if (offer.isScam) {
      const ns = score + 1;
      setScore(ns);
      setFeedback({ ok: true, tell: offer.tell });
      window.setTimeout(() => advance(ns, hp), 1100);
    } else {
      const nh = hp - 1;
      setHp(nh);
      const correct = round.offers.find((o) => o.isScam);
      setFeedback({
        ok: false,
        tell: correct?.tell ?? "That one was safe — keep looking for the red flag.",
      });
      window.setTimeout(() => advance(score, nh), 1500);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex items-center justify-between mb-3 text-white px-1">
        <div className="text-purple-200 font-black text-sm">
          Round {idx + 1} / {SCAM_ROUNDS.length}
        </div>
        <div className="text-rose-200 font-black text-sm" aria-label={`hearts ${hp} of ${SCAM_SHADOW_PLAYER_HP}`}>
          {"❤️".repeat(Math.max(0, hp))}
          {"🖤".repeat(Math.max(0, SCAM_SHADOW_PLAYER_HP - hp))}
        </div>
      </div>
      <div className="rounded-2xl bg-slate-900/60 border-2 border-slate-400/20 p-3 mb-3">
        <div className="text-slate-300 text-[10px] uppercase tracking-wider font-black mb-1">
          🕶 Scam Shadow
        </div>
        <p className="text-white text-sm font-bold">{round.prompt}</p>
      </div>
      <div className="space-y-2">
        {round.offers.map((o) => (
          <button
            key={o.id}
            onClick={() => tap(o.id)}
            disabled={!!feedback}
            className="w-full text-left rounded-2xl bg-white/5 border-2 border-white/15 active:bg-white/10 p-3 min-touch text-white text-sm leading-snug disabled:opacity-60"
          >
            {o.text}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.1 : 0.25 }}
            className={`mt-3 rounded-2xl p-3 border-2 ${
              feedback.ok
                ? "bg-emerald-900/40 border-emerald-300/40 text-emerald-100"
                : "bg-rose-900/40 border-rose-300/40 text-rose-100"
            }`}
            role="status"
          >
            <div className="text-xs font-black uppercase tracking-wider">
              {feedback.ok ? "✓ Caught it" : "✗ Missed it"}
            </div>
            <div className="text-sm mt-1">{feedback.tell}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
