import { useEffect, useState } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";
import type { SwipeEvent } from "../types/interactions";
import { lightHaptic, prefersReducedMotion } from "../services/userPreferences";
import { playSfx } from "../services/audio";
import { getCharacter } from "../data/characters";
import {
  ROYAL_ADVISOR_ID,
  getRoyalAdvisor,
  type RoyalAdvisor,
} from "../data/royalAdvisor";
import { ACTION_TONE } from "../config/designRules";
import { ConsequencePreview } from "./ConsequencePreview";
import { track } from "../services/telemetry";

interface SwipeDecisionCardProps {
  event: SwipeEvent;
  /** Optional next card (peeks behind the current card for stack effect). */
  nextEvent?: SwipeEvent | null;
  /** Task #26 — the player's chosen Royal Advisor. Defaults to Magnus. */
  advisor?: RoyalAdvisor;
  onDecide: (direction: "left" | "right") => void;
}

const SWIPE_THRESHOLD = 80;

export function SwipeDecisionCard({
  event,
  nextEvent,
  advisor,
  onDecide,
}: SwipeDecisionCardProps) {
  const [decided, setDecided] = useState<"left" | "right" | null>(null);
  const reduced = prefersReducedMotion();
  const royalAdvisor = advisor ?? getRoyalAdvisor(null);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], reduced ? [0, 0, 0] : [-12, 0, 12]);
  const leftOverlayOpacity = useTransform(x, [-150, 0], [0.6, 0]);
  const rightOverlayOpacity = useTransform(x, [0, 150], [0, 0.6]);

  const handleDecide = (direction: "left" | "right") => {
    if (decided) return;
    setDecided(direction);
    // Best-effort tactile feedback on commit. Gated by mute + iOS Safari
    // restrictions; see lightHaptic() for details.
    lightHaptic();
    // Audio commit cue, routed through the consolidated audio service so
    // the global mute toggle silences it. Right = chime (positive lean),
    // left = thud (heavier weight). Both are < MAX_SFX_DURATION_MS.
    playSfx(direction === "right" ? "chime" : "thud");
    // Slightly longer than the exit anim so the card finishes flying off.
    window.setTimeout(() => onDecide(direction), reduced ? 200 : 420);
  };

  const handleDragEnd = (_: unknown, info: { offset: { x: number }; velocity: { x: number } }) => {
    if (decided) return;
    if (Math.abs(info.offset.x) > SWIPE_THRESHOLD || Math.abs(info.velocity.x) > 400) {
      handleDecide(info.offset.x > 0 ? "right" : "left");
    }
  };

  // Phase 6 — Keyboard accessibility. Arrow keys mirror the drag gesture so
  // a player on a paired keyboard (or assistive switch input) can clear the
  // entire swipe loop without ever touching the screen. We listen at the
  // window level because the card itself isn't focusable (it's a draggable
  // motion div) and the explicit Left/Right buttons below already handle
  // Enter/Space natively.
  useEffect(() => {
    if (decided) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable) return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleDecide("left");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleDecide("right");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // handleDecide closes over `decided` via the early-return guard above,
    // so the dependency list is intentionally just `decided`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decided]);

  // Resolve semantic tone styles once per render.
  const lTone = ACTION_TONE[event.leftTone ?? "neutral"];
  const rTone = ACTION_TONE[event.rightTone ?? "neutral"];

  // Telemetry: log tones when the card first mounts (card.shown fires elsewhere).
  useEffect(() => {
    track("action.tone.rendered", { tone: event.leftTone ?? "neutral", screen: "swipe", side: "left" });
    track("action.tone.rendered", { tone: event.rightTone ?? "neutral", screen: "swipe", side: "right" });
    // Fire once per event id, not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id]);

  return (
    <div className="flex flex-col gap-4 items-center">
      <div className="relative w-full max-w-sm" style={{ minHeight: 260 }}>
        {/* Peek of the next card behind the current one — Reigns-style stack. */}
        {nextEvent && (
          <div
            aria-hidden
            className="absolute inset-0 -z-0 translate-y-3 scale-[0.96] opacity-60 pointer-events-none"
          >
            <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm border-2 border-white/15 rounded-3xl p-6 shadow-xl">
              {nextEvent.icon && (
                <div className="text-5xl mb-4 text-center select-none opacity-40">{nextEvent.icon}</div>
              )}
              <p className="text-white/40 text-xl font-bold text-center leading-snug line-clamp-3">
                {nextEvent.cardText}
              </p>
            </div>
          </div>
        )}

        <motion.div
          drag={decided ? false : "x"}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.8}
          onDragEnd={handleDragEnd}
          style={{ x, rotate }}
          animate={
            decided
              ? {
                  x: decided === "right" ? 400 : -400,
                  opacity: 0,
                  rotate: reduced ? 0 : decided === "right" ? 20 : -20,
                }
              : {}
          }
          transition={decided ? { duration: reduced ? 0.18 : 0.4, ease: "easeIn" } : undefined}
          className="relative cursor-grab active:cursor-grabbing touch-none"
        >
          {/* Semantic-tone drag overlays — color reflects action meaning, not position. */}
          <motion.div
            style={{ opacity: leftOverlayOpacity }}
            className={`absolute inset-0 bg-gradient-to-r ${lTone.overlay} to-transparent rounded-3xl pointer-events-none z-10`}
          />
          <motion.div
            style={{ opacity: rightOverlayOpacity }}
            className={`absolute inset-0 bg-gradient-to-l ${rTone.overlay} to-transparent rounded-3xl pointer-events-none z-10`}
          />

          <div className="relative bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-sm border-2 border-white/20 rounded-3xl p-6 shadow-2xl">
            {/* Phase 3 — speaker chip (cameo NPC framing the prompt). */}
            {(() => {
              const speakerId = event.speaker ?? ROYAL_ADVISOR_ID;
              // Task #26 — when the speaker IS the Royal Advisor, render the
              // player's chosen advisor (Magnus/Maeve) instead of the static
              // character-registry default. Cameo NPCs render unchanged.
              const speakerIsAdvisor = speakerId === ROYAL_ADVISOR_ID;
              const fallback = getCharacter(speakerId);
              const speakerName = speakerIsAdvisor ? royalAdvisor.name : fallback.name;
              const speakerEmoji = speakerIsAdvisor ? royalAdvisor.portraitEmoji : fallback.emoji;
              return (
                <div
                  className="absolute -top-3 left-4 inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/60 border border-white/25 backdrop-blur-sm shadow-lg select-none"
                  aria-label={`Spoken by ${speakerName}`}
                >
                  <span className="text-base leading-none" aria-hidden>{speakerEmoji}</span>
                  <span className="text-white/90 text-[10px] font-bold uppercase tracking-wider">
                    {speakerName}
                  </span>
                </div>
              );
            })()}
            {/* Phase 3 — Royal Advisor portrait, bottom-right of the card. */}
            <div
              className="absolute -bottom-3 right-3 inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-indigo-900/80 border border-indigo-300/40 backdrop-blur-sm shadow-lg select-none"
              aria-label={`${royalAdvisor.name} is watching`}
            >
              <span className="text-base leading-none" aria-hidden>{royalAdvisor.portraitEmoji}</span>
              <span className="text-indigo-100 text-[10px] font-bold uppercase tracking-wider">
                {royalAdvisor.name}
              </span>
            </div>
            {event.icon && (
              <div className="text-5xl mb-4 text-center select-none">{event.icon}</div>
            )}
            <p className="text-white text-xl font-bold text-center leading-snug">
              {event.cardText}
            </p>
            <div className="grid grid-cols-2 gap-3 mt-6 text-sm">
              <div className={`flex flex-col items-start gap-0.5 ${lTone.text}`}>
                <div className="flex items-center gap-1 font-bold">
                  <span>←</span>
                  {lTone.emoji && <span aria-hidden>{lTone.emoji}</span>}
                  <span>{event.leftLabel}</span>
                </div>
                {event.leftConsequencePreview && (
                  <ConsequencePreview preview={event.leftConsequencePreview} align="start" />
                )}
              </div>
              <div className={`flex flex-col items-end gap-0.5 ${rTone.text}`}>
                <div className="flex items-center gap-1 font-bold">
                  <span>{event.rightLabel}</span>
                  {rTone.emoji && <span aria-hidden>{rTone.emoji}</span>}
                  <span>→</span>
                </div>
                {event.rightConsequencePreview && (
                  <ConsequencePreview preview={event.rightConsequencePreview} align="end" />
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {!decided && (
        <>
          <div className="flex gap-3 w-full max-w-sm">
            <button
              onClick={() => handleDecide("left")}
              aria-label={`Choose: ${event.leftLabel} (Left arrow)`}
              className={`flex-1 py-3 ${lTone.bg} border ${lTone.border} rounded-2xl ${lTone.text} font-bold text-sm active:scale-95 transition-transform min-touch focus:outline-none focus-visible:ring-2 ${lTone.focusRing}`}
            >
              ←{lTone.emoji ? ` ${lTone.emoji}` : ""} {event.leftLabel}
            </button>
            <button
              onClick={() => handleDecide("right")}
              aria-label={`Choose: ${event.rightLabel} (Right arrow)`}
              className={`flex-1 py-3 ${rTone.bg} border ${rTone.border} rounded-2xl ${rTone.text} font-bold text-sm active:scale-95 transition-transform min-touch focus:outline-none focus-visible:ring-2 ${rTone.focusRing}`}
            >
              {event.rightLabel}{rTone.emoji ? ` ${rTone.emoji}` : ""} →
            </button>
          </div>
          <p className="text-white/40 text-[10px] text-center select-none">
            Tip: drag the card, tap a button, or use ← → arrow keys.
          </p>
        </>
      )}
    </div>
  );
}
