import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { prefersReducedMotion } from "../services/userPreferences";
import { speakAsAdvisor, stopSpeaking } from "../services/voice";

/**
 * Task #27 — Voice preview pill used on the onboarding + Settings advisor
 * pickers. Shows the current sample line in quotes and (when there is more
 * than one) a "Hear another →" button that cycles through the pool.
 *
 * The button stops click propagation so it can live inside a row whose
 * outer area is itself a clickable "Choose advisor" target.
 *
 * Reduced-motion users get an instant text swap; others get the existing
 * fade. Animation is short (≤200ms) so it never trips the design rule that
 * caps reveal-style animations at 2.0s.
 */
export function AdvisorVoicePreview({
  lines,
  advisorName,
  advisorId,
  className,
}: {
  lines: readonly string[];
  advisorName: string;
  /** Revision 12: which advisor voice reads the line aloud. */
  advisorId?: string;
  className?: string;
}) {
  const [idx, setIdx] = useState(0);
  // Revision 12: the first tap reads the line shown; later taps read the next one.
  const [heard, setHeard] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  const reduced = prefersReducedMotion();
  const safe = lines.length > 0 ? lines : [""];
  const line = safe[idx % safe.length] ?? "";
  const hasMore = safe.length > 0 && safe[0] !== "";

  return (
    <div className={className}>
      <div className="text-xs italic text-purple-300/85 min-h-[1.6em] leading-snug">
        {reduced ? (
          <span>"{line}"</span>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={idx}
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.18 }}
              className="inline-block"
            >
              "{line}"
            </motion.span>
          </AnimatePresence>
        )}
      </div>
      {hasMore && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const next = heard ? (idx + 1) % safe.length : idx;
            setIdx(next);
            setHeard(true);
            speakAsAdvisor(safe[next] ?? "", advisorId ?? advisorName);
          }}
          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-200/90 bg-white/5 hover:bg-white/10 active:bg-white/15 border border-amber-200/30 rounded-full px-2.5 py-1 min-touch"
          aria-label={`Hear another line from ${advisorName}`}
        >
          🔊 {heard ? "Hear another →" : `Hear ${advisorName}`}
        </button>
      )}
    </div>
  );
}
