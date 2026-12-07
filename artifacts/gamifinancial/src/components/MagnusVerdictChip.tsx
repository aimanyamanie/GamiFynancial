import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import type { AppliedDelta } from "../data/kingdomEvents";
import type { AgeBand } from "../data/avatars";
import {
  scoreChoiceVerdict,
  pickVerdictLine,
  verdictLabelFor,
  VERDICT_EMOJI,
} from "../services/choiceVerdict";
import { verdictPoolFor } from "../data/royalAdvisorVerdicts";
import { getRoyalAdvisor, type RoyalAdvisor } from "../data/royalAdvisor";
import { prefersReducedMotion } from "../services/userPreferences";
import { track } from "../services/telemetry";
import { speakAsAdvisor } from "../services/voice";

const VERDICT_CHIP_CLASS = {
  nod: "bg-emerald-500/20 border-emerald-400/40 text-emerald-100",
  eyebrow: "bg-amber-500/20 border-amber-400/40 text-amber-100",
  shake: "bg-rose-500/20 border-rose-400/40 text-rose-100",
} as const;

interface MagnusVerdictChipProps {
  deltas: AppliedDelta[];
  ageBand: AgeBand;
  eventId: string;
  seedSuffix?: string | number;
  /** Task #26 — the player's chosen Royal Advisor. Defaults to Magnus. */
  advisor?: RoyalAdvisor;
}

export function MagnusVerdictChip({
  deltas,
  ageBand,
  eventId,
  seedSuffix,
  advisor,
}: MagnusVerdictChipProps) {
  const reducedMotion = prefersReducedMotion();
  const a = advisor ?? getRoyalAdvisor(null);
  const verdict = useMemo(() => scoreChoiceVerdict(deltas), [deltas]);
  const verdictLine = useMemo(() => {
    const lines = verdictPoolFor(a.id)[verdict][ageBand];
    return pickVerdictLine(lines, `${eventId}|${seedSuffix ?? ""}|${a.id}`);
  }, [verdict, ageBand, eventId, seedSuffix, a.id]);
  const label = verdictLabelFor(verdict, a);

  useEffect(() => {
    track("consequence.verdict.shown", { verdict, eventId });
  }, [verdict, eventId]);
  // Revision 12: the advisor reads the verdict aloud.
  useEffect(() => {
    speakAsAdvisor(verdictLine, a.id);
  }, [verdictLine, a.id]);

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex items-start gap-2 rounded-2xl px-3 py-2 border ${VERDICT_CHIP_CLASS[verdict]}`}
      aria-label={label}
    >
      <span className="text-xl select-none shrink-0 leading-none mt-0.5">
        {VERDICT_EMOJI[verdict]}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">
          {label}
        </div>
        <div className="text-xs leading-snug mt-0.5">{verdictLine}</div>
      </div>
    </motion.div>
  );
}
