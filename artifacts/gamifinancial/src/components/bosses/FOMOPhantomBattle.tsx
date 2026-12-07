/**
 * Phase 5 — FOMO Phantom boss mechanic: resist-the-trend swipe gauntlet.
 *
 * Six pitches are presented one at a time. The player should "Pass" on every
 * one. Buying in (right) costs a heart. Reaching the end with HP > 0 wins.
 * Running out of HP loses immediately.
 *
 * Reuses the Phase-1 `SwipeDecisionCard` directly: each pitch is adapted into
 * a synthetic SwipeEvent with the FOMO Phantom as the speaker. We discard the
 * card's stat-delta plumbing (those fields are inert here) and treat the
 * direction as the resist/give-in signal — the inversion challenge the brief
 * calls out.
 */
import { useMemo, useRef, useState } from "react";
import { FOMO_PITCHES, type FomoPitch } from "../../data/fomoPhantomData";
import { FOMO_PHANTOM_PLAYER_HP } from "../../config/phase5Tuning";
import { SwipeDecisionCard } from "../SwipeDecisionCard";
import { ImpulseMonsterMascot } from "../ImpulseMonsterMascot";
import type { SwipeEvent } from "../../types/interactions";

interface Props {
  onComplete: (won: boolean, score: number) => void;
}

const NEUTRAL_DELTA = {} as const;

function pitchToSwipeEvent(pitch: FomoPitch): SwipeEvent {
  return {
    id: `fomo-${pitch.id}`,
    kind: "swipe",
    cardText: `${pitch.hook} — ${pitch.body}`,
    leftLabel: "Pass",
    rightLabel: "Buy in",
    leftOutcome: NEUTRAL_DELTA,
    rightOutcome: NEUTRAL_DELTA,
    shortLesson: "Hype is the bait. The patient wallet is the trap that doesn't close.",
    xpReward: 0,
    coinReward: 0,
    icon: "👻",
    speaker: "fomo-friend",
    leftConsequencePreview: "🛡 Heart kept",
    rightConsequencePreview: "💔 Lose a heart",
  };
}

export function FOMOPhantomBattle({ onComplete }: Props) {
  const events = useMemo(() => FOMO_PITCHES.map(pitchToSwipeEvent), []);
  const [idx, setIdx] = useState(0);
  const [hp, setHp] = useState(FOMO_PHANTOM_PLAYER_HP);
  const [resisted, setResisted] = useState(0);
  const completedRef = useRef(false);

  const finish = (won: boolean, score: number) => {
    if (completedRef.current) return;
    completedRef.current = true;
    window.setTimeout(() => onComplete(won, score), 250);
  };

  const onDecide = (direction: "left" | "right") => {
    if (completedRef.current) return;
    const resist = direction === "left";
    const nextHp = resist ? hp : hp - 1;
    const nextResisted = resist ? resisted + 1 : resisted;
    setHp(nextHp);
    setResisted(nextResisted);
    const nextIdx = idx + 1;
    if (nextHp <= 0) {
      finish(false, nextResisted);
      return;
    }
    if (nextIdx >= events.length) {
      finish(true, nextResisted);
      return;
    }
    setIdx(nextIdx);
  };

  const current = events[idx];
  const next = events[idx + 1] ?? null;

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex items-center justify-between mb-3 text-white px-1">
        <div className="text-purple-200 font-black text-sm">
          {idx + 1} / {events.length}
        </div>
        <div
          className="text-rose-200 font-black text-sm"
          aria-label={`hearts ${hp} of ${FOMO_PHANTOM_PLAYER_HP}`}
        >
          {"❤️".repeat(Math.max(0, hp))}
          {"🖤".repeat(Math.max(0, FOMO_PHANTOM_PLAYER_HP - hp))}
        </div>
      </div>
      <SwipeDecisionCard key={current.id} event={current} nextEvent={next} onDecide={onDecide} />
      <p className="text-purple-300 text-xs text-center mt-3">
        Resist every pitch. One bite costs a heart.
      </p>
      <ImpulseMonsterMascot score={85} />
    </div>
  );
}
