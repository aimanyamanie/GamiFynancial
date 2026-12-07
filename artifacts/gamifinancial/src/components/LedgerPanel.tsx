import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { STAT_META, STAT_ORDER, statTone } from "../data/kingdomStats";
import type { KingdomStats, StatKey } from "../data/kingdomStats";
import { prefersReducedMotion as readReducedMotion } from "../services/userPreferences";
import { REDUCED_MOTION_TRANSITION_MS } from "../config/designRules";

/**
 * Phase 2 — Collapsible "Ledger" panel.
 *
 * The numeric stat readouts moved off the dashboard's primary surface so
 * the kingdom scene can do the talking. Players who want the spreadsheet
 * tap "Open Ledger" — collapsed by default. The ledger is the only place
 * we still show floating "+5 / -3" deltas, so the dashboard stays calm.
 */
export interface LedgerPanelProps {
  stats: KingdomStats;
  /** Most recent per-stat changes from the last decision, if any. */
  recentDeltas?: Partial<Record<StatKey, number>>;
  /** Opens the "How to play" guide at the page that explains every score. */
  onExplain?: () => void;
}

export function LedgerPanel({ stats, recentDeltas, onExplain }: LedgerPanelProps) {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotionPref();
  // Revision 11: last turn's changes show on the closed Ledger, biggest first.
  const changes = (Object.entries(recentDeltas ?? {}) as [StatKey, number][])
    .filter(([, d]) => typeof d === "number" && d !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="ledger-panel"
        className="w-full flex items-center justify-between px-4 py-3 active:bg-white/5"
      >
        <div className="flex items-center gap-2">
          <span className="text-base select-none">📊</span>
          <span className="text-purple-100 text-sm font-bold">Kingdom Stats</span>
          {changes.length === 0 ? (
            <span className="text-purple-300 text-[11px]">All 9</span>
          ) : (
            <span className="flex flex-wrap items-center gap-1" aria-label="Last turn's stat changes">
              {changes.slice(0, 4).map(([k, d]) => {
                const good = STAT_META[k].goodDirection === "up" ? d > 0 : d < 0;
                return (
                  <motion.span
                    key={k}
                    initial={reducedMotion ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded-full border ${
                      good ? "text-emerald-200 bg-emerald-500/15 border-emerald-300/30" : "text-rose-200 bg-rose-500/15 border-rose-300/30"
                    }`}
                  >
                    {STAT_META[k].shortLabel} {d > 0 ? "+" : "\u2212"}{Math.abs(d)}
                  </motion.span>
                );
              })}
              {changes.length > 4 && <span className="text-purple-300 text-[10px]">+{changes.length - 4}</span>}
            </span>
          )}
        </div>
        <span
          aria-hidden
          className={`text-purple-200 text-xs transition-transform ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="ledger-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-2 flex items-center justify-between gap-2">
              <span className="text-purple-200 text-[10px] leading-snug">
                Stats out of 100. <span className="text-emerald-300 font-bold">↑</span> higher is better,{" "}
                <span className="text-amber-300 font-bold">↓</span> lower is better.
              </span>
              {onExplain && (
                <button
                  type="button"
                  onClick={onExplain}
                  className="shrink-0 text-[10px] font-bold text-amber-100 px-2 py-1 rounded-lg bg-amber-400/15 border border-amber-300/40"
                >
                  What do these mean?
                </button>
              )}
            </div>
            <div className="px-3 pb-3 grid grid-cols-2 gap-2">
              {STAT_ORDER.map((k) => (
                <LedgerRow
                  key={k}
                  statKey={k}
                  value={stats[k]}
                  delta={recentDeltas?.[k]}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LedgerRow({
  statKey,
  value,
  delta,
  reducedMotion,
}: {
  statKey: StatKey;
  value: number;
  delta?: number;
  reducedMotion: boolean;
}) {
  const meta = STAT_META[statKey];
  const tone = statTone(statKey, value);
  const toneColor =
    tone === "good" ? "text-emerald-300" :
    tone === "warn" ? "text-amber-300" : "text-rose-300";
  const goesUp = meta.goodDirection === "up";
  // For "down" stats (debt, risk), a negative numeric change is good.
  const deltaIsGood =
    delta == null ? false :
    goesUp ? delta > 0 : delta < 0;
  const deltaColor = deltaIsGood ? "text-emerald-300" : "text-rose-300";
  const sign = delta != null && delta > 0 ? "+" : "";
  const changed = delta != null && delta !== 0;
  const shown = useCountUp(changed && !reducedMotion ? value - delta! : value, value, reducedMotion ? 0 : 900);
  const ring = !changed ? "border-white/10" : deltaIsGood ? "border-emerald-300/60" : "border-rose-300/60";

  return (
    <motion.div
      initial={changed && !reducedMotion ? { scale: 0.96 } : false}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 14 }}
      className={`rounded-xl px-2.5 py-2 border ${ring} ${changed ? (deltaIsGood ? "bg-emerald-500/10" : "bg-rose-500/10") : "bg-black/20"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-base shrink-0 select-none">{meta.emoji}</span>
          <span className="text-white/80 text-xs font-semibold truncate">
            {meta.shortLabel}
          </span>
          <span
            className={`text-[10px] font-bold ${goesUp ? "text-emerald-300" : "text-amber-300"}`}
            aria-label={goesUp ? "higher is better" : "lower is better"}
          >
            {goesUp ? "↑" : "↓"}
          </span>
        </div>
        <div className="flex items-baseline gap-1 shrink-0">
          <span className={`text-sm font-black tabular-nums ${toneColor}`}>{shown}</span>
          {delta != null && delta !== 0 && (
            <span className={`text-[10px] font-bold ${deltaColor}`}>
              {sign}{delta}
            </span>
          )}
        </div>
      </div>
      <div className="h-1 mt-1 bg-black/40 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: changed ? `${Math.max(0, value - delta!)}%` : 0 }}
          animate={{ width: `${value}%` }}
          transition={{
            duration: reducedMotion ? REDUCED_MOTION_TRANSITION_MS / 1000 : 0.7,
            ease: "easeOut",
          }}
          className={`h-full rounded-full bg-gradient-to-r ${meta.barClass}`}
        />
      </div>
    </motion.div>
  );
}

// Local hook — mirrors the one in KingdomScene so the Ledger can shorten
// its bar fill animation under prefers-reduced-motion without depending on
// the scene component.
function useReducedMotionPref(): boolean {
  const [val, setVal] = useState<boolean>(() => readReducedMotion());
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = () => setVal(mq.matches);
    if (mq.addEventListener) mq.addEventListener("change", handler);
    else mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", handler);
      else mq.removeListener(handler);
    };
  }, []);
  return val;
}

/** Revision 11: animate a number from `from` to `to` (no animation when ms is 0). */
function useCountUp(from: number, to: number, ms: number): number {
  const [v, setV] = useState(from);
  useEffect(() => {
    if (ms <= 0 || from === to) {
      setV(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(Math.round(from + (to - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [from, to, ms]);
  return v;
}
