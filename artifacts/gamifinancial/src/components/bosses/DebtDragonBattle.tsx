/**
 * Phase 5 — Debt Dragon boss mechanic: timed payment-priority puzzle.
 *
 * The player taps debts in the order they would pay them off. Optimal order
 * is highest APR first (the "avalanche" method). Win threshold is at least
 * DEBT_DRAGON_WIN_THRESHOLD positions correct out of 4. The 90s timer
 * encourages decisive thinking; running the clock out is an automatic loss.
 *
 * Impulse Monster cameos as commentary — "patience" is the real lesson here,
 * which the mascot heckles against.
 */
import { useEffect, useRef, useState } from "react";
import { DEBT_ITEMS, optimalDebtOrder, type DebtItem } from "../../data/debtDragonData";
import { DEBT_DRAGON_TIME_SEC, DEBT_DRAGON_WIN_THRESHOLD } from "../../config/phase5Tuning";
import { ImpulseMonsterMascot } from "../ImpulseMonsterMascot";

interface Props {
  onComplete: (won: boolean, score: number) => void;
}

export function DebtDragonBattle({ onComplete }: Props) {
  const [order, setOrder] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(DEBT_DRAGON_TIME_SEC);
  const [submitted, setSubmitted] = useState(false);
  const startedRef = useRef(performance.now());
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const optimal = optimalDebtOrder(DEBT_ITEMS);

  useEffect(() => {
    const tick = window.setInterval(() => {
      const elapsed = (performance.now() - startedRef.current) / 1000;
      const remain = Math.max(0, DEBT_DRAGON_TIME_SEC - elapsed);
      setSecondsLeft(remain);
      if (remain <= 0 && !submitted) {
        setSubmitted(true);
        window.clearInterval(tick);
        // Timeout is an automatic loss; brief delay so the 0:00 lands first.
        window.setTimeout(() => onCompleteRef.current(false, 0), 250);
      }
    }, 250);
    return () => window.clearInterval(tick);
  }, [submitted]);

  const tap = (id: string) => {
    if (submitted) return;
    setOrder((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };
  const reset = () => {
    if (!submitted) setOrder([]);
  };
  const submit = () => {
    if (submitted || order.length !== DEBT_ITEMS.length) return;
    setSubmitted(true);
    let correct = 0;
    for (let i = 0; i < optimal.length; i++) {
      if (order[i] === optimal[i]) correct += 1;
    }
    const won = correct >= DEBT_DRAGON_WIN_THRESHOLD;
    window.setTimeout(() => onCompleteRef.current(won, correct), 600);
  };

  const allPlaced = order.length === DEBT_ITEMS.length;
  const lowTimer = secondsLeft <= 15;

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex items-center justify-between mb-3 text-white px-1">
        <div className={`text-sm font-black ${lowTimer ? "text-rose-300" : ""}`}>
          ⏱ {Math.ceil(secondsLeft)}s
        </div>
        <div className="text-rose-200 font-black">🐉 Debt Dragon</div>
      </div>
      <div className="rounded-2xl bg-rose-950/40 border-2 border-rose-400/30 p-4 mb-3">
        <p className="text-rose-100 text-sm leading-snug">
          Tap each debt in the order you'd pay it off. Highest interest hurts the most — pay it first.
        </p>
      </div>
      <div className="space-y-2">
        {DEBT_ITEMS.map((d: DebtItem) => {
          const orderIdx = order.indexOf(d.id);
          const placed = orderIdx >= 0;
          return (
            <button
              key={d.id}
              onClick={() => tap(d.id)}
              disabled={submitted || placed}
              className={`w-full text-left rounded-2xl border-2 p-3 transition-all min-touch flex items-center gap-3 ${
                placed
                  ? "bg-amber-900/30 border-amber-300/50"
                  : "bg-white/5 border-white/15 active:bg-white/10"
              } disabled:opacity-90`}
            >
              <span className="text-3xl shrink-0" aria-hidden>{d.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-white font-bold text-sm">{d.name}</div>
                <div className="text-white/70 text-xs">${d.amount} · {d.apr}% APR</div>
              </div>
              {placed && (
                <span className="text-amber-200 font-black text-lg shrink-0" aria-label={`position ${orderIdx + 1}`}>
                  #{orderIdx + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2 mt-4">
        <button
          onClick={reset}
          disabled={submitted || order.length === 0}
          className="flex-1 py-3 bg-white/10 border border-white/20 rounded-2xl text-white/80 font-bold text-sm active:scale-95 transition-transform min-touch disabled:opacity-40"
        >
          Reset
        </button>
        <button
          onClick={submit}
          disabled={submitted || !allPlaced}
          className="flex-1 py-3 bg-rose-500/80 text-white rounded-2xl font-black text-sm active:scale-95 transition-transform min-touch disabled:opacity-40"
        >
          Pay them off →
        </button>
      </div>
      <ImpulseMonsterMascot score={75} />
    </div>
  );
}
