import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  impulseScoreToMessage,
  impulseScoreToVisuals,
  type ImpulseReactionKind,
} from "../data/impulseMonster";
import { getRoyalAdvisor, type RoyalAdvisor } from "../data/royalAdvisor";
import { prefersReducedMotion } from "../services/userPreferences";
import type { AgeBand } from "../data/avatars";

interface ImpulseMonsterPanelProps {
  score: number;
  band: AgeBand;
  /** Most recent taunt/sulk line, if any (rendered as a quote). */
  lastReaction: { kind: ImpulseReactionKind; line: string } | null;
  /** Task #26 — the player's chosen Royal Advisor. Defaults to Magnus. */
  advisor?: RoyalAdvisor;
  onClose: () => void;
}

/**
 * Task #20 — modal sheet anchored conceptually on the mascot. Replaces the
 * auto-dismiss floating taunt popup with an opt-in panel the player opens
 * by tapping the mascot. Backdrop click + Escape both dismiss. Respects
 * `prefersReducedMotion` for entrance.
 */
export function ImpulseMonsterPanel({
  score,
  band,
  lastReaction,
  advisor,
  onClose,
}: ImpulseMonsterPanelProps) {
  const reduced = prefersReducedMotion();
  const a = advisor ?? getRoyalAdvisor(null);
  const v = impulseScoreToVisuals(score);
  const msg = impulseScoreToMessage(score, band, a.id);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const MOOD_WORD: Record<string, string> = { sleepy: "Sleepy", stirring: "Stirring", hungry: "Hungry", engorged: "Huge" };
  const moodAccent =
    msg.band === "sleepy"
      ? "text-emerald-200 border-emerald-300/40 bg-emerald-500/10"
      : msg.band === "stirring"
      ? "text-amber-200 border-amber-300/40 bg-amber-500/10"
      : msg.band === "hungry"
      ? "text-orange-200 border-orange-300/40 bg-orange-500/10"
      : "text-fuchsia-200 border-fuchsia-300/40 bg-fuchsia-500/10";

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Impulse Monster details"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.1 : 0.18 }}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <motion.div
        initial={{ y: reduced ? 0 : 20, opacity: 0, scale: reduced ? 1 : 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: reduced ? 0 : 20, opacity: 0, scale: reduced ? 1 : 0.96 }}
        transition={{ duration: reduced ? 0.12 : 0.24, ease: "easeOut" }}
        className="relative w-full max-w-sm rounded-3xl border border-fuchsia-300/30 bg-gradient-to-br from-indigo-950 via-purple-950 to-fuchsia-950 text-white shadow-2xl p-5 space-y-4"
      >
        {/* Mascot at current mood */}
        <div className="flex items-center gap-4">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: `radial-gradient(circle, rgba(217,70,239,${v.glowOpacity}) 0%, rgba(217,70,239,0) 70%)`,
              filter: `saturate(${v.saturation}%)`,
            }}
            aria-hidden
          >
            <span
              className="text-5xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
              style={{ transform: `scale(${v.scale})` }}
            >
              👾
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-fuchsia-300">
              Impulse Monster
            </div>
            <div
              className={`inline-flex items-center px-2 py-0.5 mt-1 rounded-full text-xs font-black uppercase tracking-wider border ${moodAccent}`}
            >
              {MOOD_WORD[v.moodLabel] ?? v.moodLabel}
            </div>
          </div>
        </div>

        {/* Revision 13: a meter instead of "0 / 100", which read like a bad score. */}
        <div aria-label={`Impulse meter: ${MOOD_WORD[v.moodLabel] ?? v.moodLabel}`}>
          <div className="relative h-2.5 rounded-full bg-gradient-to-r from-emerald-400/70 via-amber-400/70 to-fuchsia-500/80">
            <div
              className="absolute -top-1 w-4 h-4 rounded-full bg-white border-2 border-purple-900 shadow"
              style={{ left: `calc(${Math.max(0, Math.min(100, score))}% - 8px)` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-bold text-purple-200 mt-1.5">
            <span>Calm</span>
            <span>Out of control</span>
          </div>
        </div>

        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 mb-1">
            How it works
          </div>
          <p className="text-sm leading-snug">
            It grows when you choose impulse spending, borrowing or risky moves, and shrinks when
            you save. It does not change your stats or coins; it shows your habits. Keep it sleepy.
          </p>
        </div>

        {/* Score meaning */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 mb-1">
            What this means
          </div>
          <p className="text-sm leading-snug">{msg.meaning}</p>
        </div>

        {/* Last reaction quote */}
        {lastReaction && (
          <div
            className={`rounded-xl border p-3 ${
              lastReaction.kind === "taunt"
                ? "bg-fuchsia-500/10 border-fuchsia-300/30"
                : "bg-slate-500/10 border-slate-300/30"
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 mb-1">
              {lastReaction.kind === "taunt"
                ? "Last taunt"
                : "Last sulk"}
            </div>
            <p className="text-sm italic leading-snug">"{lastReaction.line}"</p>
          </div>
        )}

        {/* Magnus tip */}
        <div className="rounded-xl bg-yellow-500/10 border border-yellow-300/30 p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-yellow-300 mb-1">
            {a.name}'s tip
          </div>
          <p className="text-sm leading-snug">{msg.tip}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-white text-purple-950 font-bold text-sm active:scale-95 transition-transform"
        >
          Close
        </button>
      </motion.div>
    </motion.div>
  );
}
