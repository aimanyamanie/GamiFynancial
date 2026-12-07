/**
 * Phase 5 — Coin Catcher mini-game.
 *
 * 20-second arcade burst. Player drags or arrow-keys a basket along the
 * bottom of an arena; coins (+) and bills (−) fall from the top. Score is
 * floored at zero. On timeout, calls `onComplete(score)` once.
 *
 * Gated diegetically by the Hustle Cousin invite (see HustleCousinInvite).
 *
 * Implementation note: a single 80ms loop drives spawning, collision, and
 * a "tick" state bump that re-renders the falling items at their new
 * `top: tt%` positions. Collision detection runs OUTSIDE any setState
 * updater (using `itemsRef` as the authoritative source) so it can't be
 * double-invoked by React StrictMode's purity probe — that previously
 * caused catches to be silently dropped on the next render and resulted
 * in players seeing a 0-coin payout despite catching items.
 */
import { useEffect, useRef, useState } from "react";
import { COIN_CATCHER_RULES } from "../data/coinCatcher";
import { prefersReducedMotion } from "../services/userPreferences";
import { playSfx } from "../services/audio";

interface Props {
  onComplete: (coinsEarned: number) => void;
}

interface FallItem {
  id: number;
  kind: "coin" | "bill";
  /** X position as a percentage of arena width [10..90]. */
  xPct: number;
  /** performance.now() timestamp when the item spawned. */
  startedAt: number;
}

export function CoinCatcherGame({ onComplete }: Props) {
  const reduced = prefersReducedMotion();
  const [secondsLeft, setSecondsLeft] = useState<number>(COIN_CATCHER_RULES.durationSec);
  // `score` drives the on-screen counter; `scoreRef` is the authoritative
  // accumulator written to synchronously inside the loop so the final-tick
  // payout is never racing a pending React state flush.
  const [score, setScore] = useState(0);
  const [basketX, setBasketX] = useState(50);
  const [items, setItems] = useState<FallItem[]>([]);
  // Re-render driver — bumped each loop tick so falling items reposition
  // even when no spawn/cull happened that tick.
  const [, setTick] = useState(0);

  const arenaRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);
  const startedAtRef = useRef<number>(performance.now());
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const basketXRef = useRef(basketX);
  basketXRef.current = basketX;
  const scoreRef = useRef(0);
  // Mirror items into a ref so collision math doesn't depend on a stale
  // setState closure or get re-invoked by StrictMode's double-render.
  const itemsRef = useRef<FallItem[]>([]);
  itemsRef.current = items;

  // Main loop: countdown + spawn + collision detect + tick.
  useEffect(() => {
    const fallMs = COIN_CATCHER_RULES.fallDurationMs;
    let lastSpawn = performance.now();
    const loop = window.setInterval(() => {
      const now = performance.now();
      const elapsedSec = (now - startedAtRef.current) / 1000;
      const remain = Math.max(0, COIN_CATCHER_RULES.durationSec - elapsedSec);
      setSecondsLeft(remain);

      // ── Collision detection (authoritative, runs ONCE per tick) ────────
      const arena = arenaRef.current;
      // `||` not `??` so a zero-width arena (mid-layout) falls back to the
      // sane default rather than collapsing every itemX to 0.
      const arenaW = arena?.clientWidth || 320;
      const basketHalfPx = 56; // generous catch radius, ages 10–20
      const caughtIds = new Set<number>();
      let dScore = 0;
      for (const it of itemsRef.current) {
        const tt = (now - it.startedAt) / fallMs;
        // Wider window than before (was 0.82–0.94 = ~264ms; now ~440ms)
        // so a ~80ms loop reliably gets multiple checks per item.
        if (tt >= 0.78 && tt <= 0.98) {
          const itemX = (it.xPct / 100) * arenaW;
          const basketCenter = (basketXRef.current / 100) * arenaW;
          if (Math.abs(itemX - basketCenter) <= basketHalfPx) {
            dScore += it.kind === "coin"
              ? COIN_CATCHER_RULES.coinValue
              : -COIN_CATCHER_RULES.billPenalty;
            caughtIds.add(it.id);
          }
        }
      }
      if (dScore !== 0) {
        scoreRef.current = Math.max(0, scoreRef.current + dScore);
        setScore(scoreRef.current);
        // One SFX per tick, never per-item, so a wave of catches can't
        // stack overlapping oscillators. Mute is honored inside playSfx.
        playSfx(dScore > 0 ? "coin" : "thud");
      }

      // ── Spawn (pure state update, no closure side-effects) ─────────────
      if (remain > 0 && now - lastSpawn >= COIN_CATCHER_RULES.spawnIntervalMs) {
        lastSpawn = now;
        idRef.current += 1;
        const kind: "coin" | "bill" = Math.random() < 0.72 ? "coin" : "bill";
        const newItem: FallItem = {
          id: idRef.current,
          kind,
          xPct: 10 + Math.random() * 80,
          startedAt: now,
        };
        setItems((prev) => [
          // Drop already-caught + off-screen items at the same time as we
          // append the new spawn — single state write per tick.
          ...prev.filter(
            (it) =>
              !caughtIds.has(it.id) && (now - it.startedAt) / fallMs < 1.06,
          ),
          newItem,
        ]);
      } else if (caughtIds.size > 0 || itemsRef.current.length > 0) {
        // No spawn this tick — still need to drop caught/off-screen items.
        setItems((prev) =>
          prev.filter(
            (it) =>
              !caughtIds.has(it.id) && (now - it.startedAt) / fallMs < 1.06,
          ),
        );
      }

      setTick((t) => (t + 1) % 1_000_000);

      if (remain <= 0 && !finishedRef.current) {
        finishedRef.current = true;
        window.clearInterval(loop);
        // Brief pause so the final score number is readable before handoff.
        window.setTimeout(() => onCompleteRef.current(scoreRef.current), 350);
      }
    }, 80);
    return () => window.clearInterval(loop);
  }, []);

  // Pointer / touch — set basket to pointer X.
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const arena = arenaRef.current;
    if (!arena) return;
    const r = arena.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    setBasketX(Math.max(8, Math.min(92, x)));
  };

  // Keyboard — arrow keys nudge basket. Useful for desktop testing and
  // accessibility (e.g. switch users on a paired keyboard).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setBasketX((x) => Math.max(8, x - 6));
      if (e.key === "ArrowRight") setBasketX((x) => Math.min(92, x + 6));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Render.
  const fallMs = COIN_CATCHER_RULES.fallDurationMs;
  const renderNow = performance.now();

  return (
    <div className="flex flex-col items-stretch w-full max-w-sm mx-auto select-none">
      <div className="flex items-center justify-between text-white px-1 mb-2">
        <div className="text-sm font-black">⏱ {Math.ceil(secondsLeft)}s</div>
        <div className="text-amber-300 font-black">🪙 {score}</div>
      </div>
      <div
        ref={arenaRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerMove}
        className="relative w-full h-[420px] bg-gradient-to-b from-indigo-900/60 to-violet-950/80 rounded-3xl border-2 border-white/15 overflow-hidden touch-none cursor-pointer"
        role="application"
        aria-label={
          reduced
            ? "Coin catcher arena. Tap to move basket."
            : "Coin catcher arena. Drag inside or use arrow keys to move basket."
        }
      >
        {items.map((it) => {
          const tt = Math.min(1, Math.max(0, (renderNow - it.startedAt) / fallMs));
          return (
            <div
              key={it.id}
              className="absolute text-3xl pointer-events-none"
              style={{
                left: `${it.xPct}%`,
                top: `${tt * 100}%`,
                transform: "translate(-50%, -50%)",
              }}
              aria-hidden
            >
              {it.kind === "coin" ? "🪙" : "📃"}
            </div>
          );
        })}
        <div
          className="absolute text-5xl pointer-events-none"
          style={{
            left: `${basketX}%`,
            bottom: "3%",
            transform: "translateX(-50%)",
            transition: reduced ? "none" : "left 80ms linear",
          }}
          aria-hidden
        >
          🧺
        </div>
      </div>
      <p className="text-purple-300 text-xs text-center mt-2">
        Drag inside the arena, or use ← → arrow keys.
      </p>
    </div>
  );
}
