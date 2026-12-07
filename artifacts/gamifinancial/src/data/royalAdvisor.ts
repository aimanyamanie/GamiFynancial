/**
 * Phase 3 — The Royal Advisor (registry).
 *
 * Task #26 — players choose between two Royal Advisors:
 *   • Magnus (default, established voice) — male wizard.
 *   • Maeve — female sorceress alternative.
 *
 * Both share the same overall ETHOS — warm, dry, observational; past-tense
 * commentary rather than future-tense instruction; never "should/shouldn't",
 * never preachy. But Task #28 introduces real voice differentiation so
 * picking Maeve feels like a different presence at your side, not a re-skin.
 *
 * ───────────────────────────────────────────────────────────────────────
 *  VOICE SPEC — Magnus vs Maeve
 * ───────────────────────────────────────────────────────────────────────
 *  Magnus (default):
 *    • Cadence: courtly, slightly clipped. Sentences land on the noun.
 *    • Interjections: "Hm." "Mm." "Ah."
 *    • Address: "Sire" (rare, sparingly used).
 *    • Imagery: ledgers, purses, chests, creditors, queues, taps, tolls.
 *      Mercantile / household-finance vocabulary.
 *    • Tells: "In my experience…", "Old rule.", "Quiet move."
 *
 *  Maeve:
 *    • Cadence: same warm/dry, but with a beat more lyricism. Slightly
 *      longer breath; willing to end on a rhetorical micro-question.
 *    • Interjections: "Ah." "So." "There." "Mm-hm."
 *    • Address: no honorific (or "my lord", very rarely). Never "Sire".
 *    • Imagery: tides, weather, currents, threads, gardens, embers, seeds,
 *      weight, balance. Elemental / weaving / seasonal vocabulary.
 *    • Tells: "Notice that.", "The pattern holds.", "Threads either way."
 *
 *  What is NOT different:
 *    • Both are observational, not instructional.
 *    • Both avoid banned tier words and the financial-lexicon synonyms.
 *    • Both use plain English at the player's age band.
 *    • Verdict structure (nod / eyebrow / shake) and impulse-score mood
 *      bands (sleepy / stirring / hungry / engorged) are shared.
 *
 *  Surfaces that carry per-advisor copy (Task #28):
 *    1. Verdict chip lines — `royalAdvisorVerdicts.ts` is keyed by
 *       advisor id, with Magnus + Maeve pools per verdict per age band.
 *    2. Impulse panel tips — `impulseMonster.ts` SCORE_MESSAGES is keyed
 *       by advisor id, with Magnus + Maeve "tip" lines per mood band.
 *    3. Per-card advisor reaction overlays — `SwipeEvent` carries
 *       optional `leftAdvisorReactionMaeve` / `rightAdvisorReactionMaeve`
 *       (plus per-age-band overrides). When a Maeve override is missing
 *       for a given side, the overlay falls back to the Magnus line so
 *       gameplay never goes voiceless mid-roll-out.
 * ───────────────────────────────────────────────────────────────────────
 *
 * The `verdictLabelFor` helper (in `services/choiceVerdict.ts`) reads
 * from this registry so every "X nods / raises an eyebrow / shakes Y
 * head" surface stays in sync with the player's pick.
 */
import type { StatDelta } from "../types/interactions";
import type { AgeBand } from "./avatars";

export type AdvisorExpression = "neutral" | "pleased" | "worried" | "exasperated";

export type RoyalAdvisorId = "magnus" | "maeve";

export interface RoyalAdvisor {
  id: RoyalAdvisorId;
  name: string;
  /** Possessive pronoun used in "shakes ___ head" style labels. */
  pronounPossessive: "his" | "her";
  /** Emoji shown wherever the advisor's portrait/avatar appears. */
  portraitEmoji: string;
  /** Short bio shown on the picker (onboarding + settings). */
  intro: string;
  /** One-line voice sample so the player can hear the tone before picking. */
  sample: string;
  /**
   * Task #27 — Voice preview pool used on the onboarding + Settings advisor
   * pickers. Each age band carries 2–3 distinct lines drawn from the same
   * voice the player will actually hear in-game (post-swipe reactions,
   * impulse tips, verdict chips). Tapping "Hear another" on a picker card
   * cycles through these so Magnus and Maeve actually feel different on
   * the way in.
   *
   * The first entry per band MUST match (or be a close cousin of) the
   * existing `sample` line so back-compat surfaces (linter, Phase 3 demo)
   * still see the canonical sample. Every band needs ≥1 line — the content
   * linter enforces this.
   */
  samplesByBand: Record<AgeBand, readonly string[]>;
}

export const ROYAL_ADVISORS: Record<RoyalAdvisorId, RoyalAdvisor> = {
  magnus: {
    id: "magnus",
    name: "Magnus",
    pronounPossessive: "his",
    portraitEmoji: "🧙‍♂️",
    intro:
      "An old wizard who has watched many kingdoms rise and fall. Warm, dry, observational.",
    sample: "Hm. That's the choice that usually pays back the loudest.",
    samplesByBand: {
      "10-13": [
        "Hm. That's the choice that usually pays back the loudest.",
        "Ah. A small purse today often grows into a bigger one tomorrow.",
        "Hm. A coin you didn't spend is a coin you never had to chase.",
      ],
      "14-17": [
        "Hm. The ledger remembers either way, sire.",
        "Quiet move. Those tend to age well.",
        "Hm. Spend like a king today, queue at the door tomorrow. Old rule.",
      ],
      "18-20": [
        "Hm. The kind of choice that quietly stacks in your favor.",
        "Ah. The tolls were always there. You just felt them today.",
        "In my experience, that's the move the rivals never see coming.",
      ],
    },
  },
  maeve: {
    id: "maeve",
    name: "Maeve",
    pronounPossessive: "her",
    portraitEmoji: "🧙‍♀️",
    intro:
      "A seasoned sorceress with a steady gaze. Crisp, wise and quietly amused.",
    sample: "Hm. A small choice. The kind that quietly compounds either way.",
    samplesByBand: {
      "10-13": [
        "Hm. A small choice. The kind that quietly compounds either way.",
        "So. A seed today, a tree later. Notice that.",
        "Ah. The tide pulls both ways. You picked a direction.",
      ],
      "14-17": [
        "There. The pattern holds. Threads either way, my lord.",
        "Mm-hm. A quiet current. Easy to miss until it carries you.",
        "So. You traded weight for breath. Most don't notice the swap.",
      ],
      "18-20": [
        "Notice that. The threads were there; you chose which one to pull.",
        "Hm. Embers like that tend to catch later, not sooner.",
        "Ah. A small balance shift. The garden remembers.",
      ],
    },
  },
};

export const ROYAL_ADVISOR_IDS: readonly RoyalAdvisorId[] = ["magnus", "maeve"];

export const DEFAULT_ROYAL_ADVISOR_ID: RoyalAdvisorId = "magnus";

/** Resolve a (possibly invalid) id to a Royal Advisor record; falls back to Magnus. */
export function getRoyalAdvisor(
  id: RoyalAdvisorId | string | null | undefined,
): RoyalAdvisor {
  if (id && (id === "magnus" || id === "maeve")) return ROYAL_ADVISORS[id];
  return ROYAL_ADVISORS[DEFAULT_ROYAL_ADVISOR_ID];
}

/**
 * Task #27 — Resolve the preview line pool for a given advisor + age band.
 * Falls back to the Builder (14-17) pool when the band is unknown so the
 * picker always renders ≥1 line. Always returns ≥1 line because the
 * registry guarantees per-band coverage (linter-enforced).
 */
export function getAdvisorSamples(
  advisor: RoyalAdvisor,
  ageBand: AgeBand | null | undefined,
): readonly string[] {
  const band: AgeBand =
    ageBand === "10-13" || ageBand === "14-17" || ageBand === "18-20"
      ? ageBand
      : "14-17";
  const pool = advisor.samplesByBand[band];
  if (pool && pool.length > 0) return pool;
  return [advisor.sample];
}

/** Character-registry id used by the cameo/character system. Unchanged. */
export const ROYAL_ADVISOR_ID = "royal-advisor";

/**
 * Back-compat: the default advisor's display name. Live screens should
 * prefer `getRoyalAdvisor(state.player.royalAdvisorId).name`; this constant
 * remains for legacy fallbacks (e.g. the character registry default).
 */
export const ROYAL_ADVISOR_NAME = ROYAL_ADVISORS[DEFAULT_ROYAL_ADVISOR_ID].name;

/**
 * Back-compat: list of advisor candidates with `{name, sample}` shape used
 * by the content linter + Phase 3 demo. Sourced directly from the registry.
 */
export const ROYAL_ADVISOR_NAME_OPTIONS: readonly { name: string; sample: string }[] =
  ROYAL_ADVISOR_IDS.map((id) => ({
    name: ROYAL_ADVISORS[id].name,
    sample: ROYAL_ADVISORS[id].sample,
  }));

/** Per-expression emoji badge shown next to the advisor portrait. */
export const ADVISOR_EXPRESSION_BADGE: Record<AdvisorExpression, string> = {
  neutral: "•",
  pleased: "✨",
  worried: "💭",
  exasperated: "❗",
};

/** Tailwind ring/halo accent per expression — used for portrait outline. */
export const ADVISOR_EXPRESSION_RING: Record<AdvisorExpression, string> = {
  neutral: "ring-white/30",
  pleased: "ring-emerald-300/70",
  worried: "ring-amber-300/70",
  exasperated: "ring-rose-300/80",
};

/** Tiny accent gradient behind the portrait, per expression. */
export const ADVISOR_EXPRESSION_GLOW: Record<AdvisorExpression, string> = {
  neutral: "from-white/10 to-white/5",
  pleased: "from-emerald-400/30 to-teal-400/10",
  worried: "from-amber-400/30 to-yellow-400/10",
  exasperated: "from-rose-400/35 to-orange-400/15",
};

/**
 * Map a chosen swipe outcome's stat delta to one of 4 expression states.
 * Pure function — no side effects, easy to demo with a slider.
 */
export function expressionFromDelta(delta: StatDelta | undefined | null): AdvisorExpression {
  if (!delta) return "neutral";
  const riskD = delta.risk ?? 0;
  const debtD = delta.debt ?? 0;
  if (riskD >= 6 || debtD >= 10) return "exasperated";

  const good =
    (delta.cash ?? 0) +
    (delta.savings ?? 0) +
    (delta.investment ?? 0) +
    (delta.business ?? 0) +
    (delta.mood ?? 0) +
    (delta.opportunity ?? 0) +
    (delta.health ?? 0);
  const bad = riskD + debtD;
  const net = good - bad;
  if (net >= 6) return "pleased";
  if (net <= -6) return "worried";
  return "neutral";
}
