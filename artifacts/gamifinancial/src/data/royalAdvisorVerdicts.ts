/**
 * Task #21 / #26 / #28 — Royal Advisor verdict voice lines.
 *
 * Per-advisor pools, picked deterministically per turn (seed = eventId
 * + turn). Both advisors share the warm/dry/observational ethos but
 * carry distinct phrasing tendencies — see the voice spec at the top
 * of `royalAdvisor.ts`:
 *   • Magnus — mercantile imagery (ledgers, purses, queues, tolls);
 *     courtly clipped cadence; opens with "Hm." / "Mm." / "Ah."
 *   • Maeve  — elemental/weaving imagery (tides, threads, embers,
 *     gardens, weather); slightly more lyrical; opens with "Ah." /
 *     "So." / "There." / "Mm-hm."
 *
 * Lines never name the advisor (the chip label already does that) and
 * never use future-tense instruction ("you should"). Past-tense
 * observation only.
 */
import type { AgeBand } from "./avatars";
import type { RoyalAdvisorId } from "./royalAdvisor";
import type { ChoiceVerdict } from "../services/choiceVerdict";

export type AdvisorVerdictPool = Record<ChoiceVerdict, Record<AgeBand, readonly string[]>>;

const MAGNUS_VERDICTS: AdvisorVerdictPool = {
  nod: {
    "10-13": [
      "That one stacks up nicely. Future-you thanks you.",
      "Quiet win. The kingdom barely noticed and that's the point.",
      "Smart move. The good kind that compounds.",
    ],
    "14-17": [
      "Solid call. The kind that pays back in the background.",
      "That's a move I'd watch you make twice.",
      "Patient play. The kingdom rewards those quietly.",
    ],
    "18-20": [
      "Net positive across the portfolio. Well-placed.",
      "Disciplined. That's the trade with the better expected value.",
      "Good allocation. The compounding will do the loud work.",
    ],
  },
  eyebrow: {
    "10-13": [
      "Mixed bag. Some gain, some sting.",
      "Could go either way. Let's see what next turn brings.",
      "Not bad, not great. The kingdom shrugs.",
    ],
    "14-17": [
      "Fair trade-off. The wins and losses roughly cancel.",
      "Reasonable, if not bold. Worth watching what follows.",
      "Mixed signals. The kingdom holds steady for now.",
    ],
    "18-20": [
      "Roughly neutral expected value. Acceptable, not optimal.",
      "Trade-off priced in. We'll see how the second-order effects land.",
      "Defensible. The downside is contained, the upside is modest.",
    ],
  },
  shake: {
    "10-13": [
      "Oof. That one bites later, not now.",
      "The kingdom felt that. Let's recover next turn.",
      "Costly. Worth remembering for the next one like it.",
    ],
    "14-17": [
      "Steep price. The kind that quietly compounds the wrong way.",
      "I've seen kingdoms lose months to that exact call.",
      "Net damage across the portfolio. Recoverable, but loud.",
    ],
    "18-20": [
      "Negative expected value. The risk side outweighed the gain.",
      "That's a drawdown without the matching upside.",
      "Costly allocation. The downside priced in faster than the reward.",
    ],
  },
};

const MAEVE_VERDICTS: AdvisorVerdictPool = {
  nod: {
    "10-13": [
      "Ah. A small seed, planted well. Notice the weight of it.",
      "There. The kind of choice that warms the room hours later.",
      "Mm-hm. Quiet good. The pattern holds.",
    ],
    "14-17": [
      "So — patient hands. The tide carries that one forward.",
      "Threads pulled the right way. Future-you feels the warmth.",
      "A garden choice. Slow growing, hard to undo.",
    ],
    "18-20": [
      "Ah. The currents align — every band moved in your favor.",
      "Notice that — the balance tipped clean. A patient harvest.",
      "Threads woven the strong way. Compounding does the rest.",
    ],
  },
  eyebrow: {
    "10-13": [
      "Mm-hm. Threads either way. The kingdom waits.",
      "Half ember, half ash. Could go warm again, could go cold.",
      "A small puzzle. Some weight gained, some lost.",
    ],
    "14-17": [
      "So — a balanced step. The tide neither rose nor fell.",
      "Some threads pulled, some loosened. The weave holds.",
      "Neither sun nor storm. A weather-watching kind of turn.",
    ],
    "18-20": [
      "Ah. The currents cancel — the balance barely moved.",
      "Trade-off woven evenly. The second-order weather decides this one.",
      "Neither gain nor drift. The pattern is steady; the verdict, mild.",
    ],
  },
  shake: {
    "10-13": [
      "Hm. The ember dimmed. We can stoke it back next turn.",
      "A heavy thread to carry. Let's set some weight down soon.",
      "Storm rolled in. Nothing the kingdom can't outlast.",
    ],
    "14-17": [
      "So — the tide pulled the wrong way. Felt it in the bones.",
      "Threads tangled. Costly, but the pattern is still ours to re-weave.",
      "A cold front. The kingdom shivered; it didn't break.",
    ],
    "18-20": [
      "Ah. The currents ran against you — risk swallowed the reward.",
      "A storm-loss. The downside arrived faster than the harvest.",
      "Notice that — the weave thinned. Recoverable, but the chill was real.",
    ],
  },
};

export const ROYAL_ADVISOR_VERDICTS: Record<RoyalAdvisorId, AdvisorVerdictPool> = {
  magnus: MAGNUS_VERDICTS,
  maeve: MAEVE_VERDICTS,
};

/**
 * Back-compat helper: pick the pool for a given advisor id, falling
 * back to Magnus when the id is unknown. Call sites that haven't
 * been wired to pass an advisor still resolve cleanly.
 */
export function verdictPoolFor(advisorId: RoyalAdvisorId | string | null | undefined): AdvisorVerdictPool {
  if (advisorId === "maeve") return MAEVE_VERDICTS;
  return MAGNUS_VERDICTS;
}
