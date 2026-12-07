/**
 * Phase 3 — Impulse Monster mascot.
 *
 * Persistent dashboard mascot whose size + saturation interpolate over the
 * cumulative `impulseScore` (0–100, persisted on PlayerState since Phase 0).
 *
 * Score updates: high-Risk / low-Savings choices feed the monster; disciplined
 * choices (low Risk, growing Savings) shrink it. After each swipe, if the
 * delta is meaningful, surface a one-shot taunt (impulsive) or sulk
 * (disciplined) popup. Tone is tempting/casual, never cruel.
 */
import type { AgeBand } from "./avatars";
import type { StatDelta } from "../types/interactions";
import type { RoyalAdvisorId } from "./royalAdvisor";

export const IMPULSE_MONSTER_ID = "impulse-monster";

/**
 * Compute the change in impulse score from a swipe's resolved stat delta.
 * Risk and debt rises feed it; savings rises shrink it. Clamped to ±10 so
 * a single dramatic card can't spike the mascot from calm to maxed-out.
 */
export function computeImpulseDelta(delta: StatDelta | undefined | null): number {
  if (!delta) return 0;
  const riskD = delta.risk ?? 0;
  const debtD = delta.debt ?? 0;
  const savingsD = delta.savings ?? 0;
  const moodD = delta.mood ?? 0;
  // Weight Risk highest — the monster mainly responds to fragility. Mood is
  // included on a small positive weight: a sugar-high choice (mood up while
  // savings down / risk up) feeds the monster a little extra, but a calm
  // mood-up from a disciplined win still reads as net negative because the
  // savings/risk weights dominate.
  const raw = 0.6 * riskD + 0.4 * debtD - 0.6 * savingsD + 0.2 * moodD;
  return Math.max(-10, Math.min(10, Math.round(raw)));
}

/**
 * Threshold (in impulse-score points changed by a single swipe) above which
 * we surface a taunt / sulk popup. Below it, the mascot just slides quietly.
 */
export const IMPULSE_REACTION_THRESHOLD = 3;

/** Kind of one-shot popup the mascot just emitted. */
export type ImpulseReactionKind = "taunt" | "sulk";

/**
 * Author lines per band so the mascot reads age-appropriate. Tone:
 *   • taunt = tempting/playful ("see how good that felt?") — never cruel.
 *   • sulk  = small, disappointed grumble ("boring") — never preachy.
 *
 * Spec calls for ~12 taunts and ~6 sulks per band.
 */
export const TAUNTS: Record<AgeBand, readonly string[]> = {
  "10-13": [
    "Ooh, that felt good, didn't it?",
    "Treats > tomorrow. Always.",
    "See? One little splurge won't hurt.",
    "Future you can deal with it.",
    "Nice. Let's do it again.",
    "Saving is sooo boring anyway.",
    "Mmm, that was the fun choice.",
    "Don't think too hard about it.",
    "You earned this, right?",
    "Just one more, what could happen?",
    "Plans are for grown-ups.",
    "Hee hee. I'm getting bigger.",
  ],
  "14-17": [
    "Mmm. That felt good, didn't it?",
    "See? Spreadsheets aren't even fun.",
    "Future-you's problem now.",
    "Once won't matter. (Five times might.)",
    "Look at me grow. Cute, right?",
    "Hey, you only live once.",
    "Discipline is so last season.",
    "Quick dopamine, no regrets. Mostly.",
    "Risk is just spice, my friend.",
    "Saving? In this economy?",
    "Let's pretend the bill won't come.",
    "I love when you don't think first.",
  ],
  "18-20": [
    "Mmm. That felt good, didn't it?",
    "Future-you can absolutely afford it. Probably.",
    "Risk premium tastes like sugar. Have more.",
    "Compounding is overrated. Vibes are forever.",
    "You're young; the math doesn't apply yet.",
    "Discipline is for people without you.",
    "I love a leveraged decision. Look at me grow.",
    "Just one more swipe like that, I promise.",
    "Optionality? Boring. Spend the option.",
    "Volatility is the spice of life, baby.",
    "Past-you would be so proud. (Of me.)",
    "Don't read the fine print. It bites.",
  ],
};

export const SULKS: Record<AgeBand, readonly string[]> = {
  "10-13": [
    "Boring.",
    "Aw, no fun.",
    "Hmph. I'll wait.",
    "Saving is so dull.",
    "Fine. Be that way.",
    "I'll just nap, then.",
  ],
  "14-17": [
    "Boring.",
    "Disciplined. Gross.",
    "Ugh, fine. I'll shrink.",
    "Patience is a vibe-killer.",
    "Whatever. Next swipe is mine.",
    "You're no fun today.",
  ],
  "18-20": [
    "Boring.",
    "Saving again? Yawn.",
    "Discipline. Gross. I'll wait.",
    "Long-horizon thinking is so cringe.",
    "I'll be back. They always come back.",
    "Fine. Shrink me. For now.",
  ],
};

/** Pick a band-appropriate taunt or sulk line at random. */
export function pickImpulseLine(kind: ImpulseReactionKind, band: AgeBand): string {
  const pool = kind === "taunt" ? TAUNTS[band] : SULKS[band];
  return pool[Math.floor(Math.random() * pool.length)];
}

// ─── Visual mapping (used by the mascot component) ──────────────────────────

/**
 * Linear interpolation helpers for the mascot's visual scale.
 * The mascot is intentionally small and persistent — it's a mood gauge,
 * not a jump-scare. Even at 100 it stays well inside the corner.
 */
export interface MascotVisuals {
  /** CSS scale factor, 0.55 (sleepy at 0) → 1.25 (engorged at 100). */
  scale: number;
  /** CSS filter saturation %, 40 (washed out) → 130 (lurid). */
  saturation: number;
  /** Opacity for the glow ring behind the monster. */
  glowOpacity: number;
  /** A short verbal mood label, surfaced as the aria-label for screen readers. */
  moodLabel: string;
}

export function impulseScoreToVisuals(score: number): MascotVisuals {
  const s = Math.max(0, Math.min(100, score));
  const t = s / 100;
  const scale = 0.55 + 0.7 * t;
  const saturation = 40 + 90 * t;
  const glowOpacity = 0.15 + 0.55 * t;
  const moodLabel =
    s < 20 ? "sleepy" : s < 45 ? "stirring" : s < 75 ? "hungry" : "engorged";
  return { scale, saturation, glowOpacity, moodLabel };
}

/**
 * Four mood bands mirroring `impulseScoreToVisuals` thresholds:
 *   < 20 = sleepy, < 45 = stirring, < 75 = hungry, ≥ 75 = engorged.
 */
export type ImpulseMoodBand = "sleepy" | "stirring" | "hungry" | "engorged";

export function scoreToMoodBand(score: number): ImpulseMoodBand {
  const s = Math.max(0, Math.min(100, score));
  return s < 20 ? "sleepy" : s < 45 ? "stirring" : s < 75 ? "hungry" : "engorged";
}

/** What the score means + the chosen Royal Advisor's one-line tip, per band. */
export interface ImpulseScoreMessage {
  band: ImpulseMoodBand;
  meaning: string;
  tip: string;
}

/**
 * Voice = Royal Advisor (warm, dry, observational; never preachy). The
 * "meaning" line is advisor-agnostic — it describes what the score
 * currently says about the player. The "tip" line is the chosen
 * advisor's one-sentence nudge toward shrinking the monster — phrased
 * as observation, not instruction. The advisor-specific tip is filled
 * in by `impulseScoreToMessage` from `ADVISOR_TIPS` below.
 *
 * Authored per age band so the tone scales with the reader.
 */
const SCORE_MESSAGES: Record<AgeBand, Record<ImpulseMoodBand, ImpulseScoreMessage>> = {
  "10-13": {
    sleepy: {
      band: "sleepy",
      meaning: "Calm and steady. The monster is dozing in the corner.",
      tip: "Saving a little, even once, keeps it sleepy.",
    },
    stirring: {
      band: "stirring",
      meaning: "Awake and curious. A few snack choices fed it a bit.",
      tip: "One careful swipe and it'll yawn right back to sleep.",
    },
    hungry: {
      band: "hungry",
      meaning: "Growing fast. It liked those risky picks.",
      tip: "A save or a 'wait and see' choice next turn shrinks it quickly.",
    },
    engorged: {
      band: "engorged",
      meaning: "Big and bouncy. It's been eating well lately.",
      tip: "Two patient choices in a row and it starts to slim down.",
    },
  },
  "14-17": {
    sleepy: {
      band: "sleepy",
      meaning: "Calm. The monster's not interested in you today.",
      tip: "Keep saving a sliver here and there — it stays bored.",
    },
    stirring: {
      band: "stirring",
      meaning: "Mildly awake. A couple of impulsive calls woke it up.",
      tip: "Pick the patient option once and it'll settle again.",
    },
    hungry: {
      band: "hungry",
      meaning: "It's eating well. Risky swipes are its favorite snack.",
      tip: "A clean save or a passed-on temptation will trim it down.",
    },
    engorged: {
      band: "engorged",
      meaning: "Loud and large. Recent choices have been generous to it.",
      tip: "Two disciplined swipes in a row is usually enough to deflate it.",
    },
  },
  "18-20": {
    sleepy: {
      band: "sleepy",
      meaning: "Quiet. Discipline is, as ever, deeply uninteresting to it.",
      tip: "Steady saving keeps it dozing. Boring is the goal.",
    },
    stirring: {
      band: "stirring",
      meaning: "Warming up. A few high-risk picks gave it a stretch.",
      tip: "One deliberate, low-risk choice and it loses interest.",
    },
    hungry: {
      band: "hungry",
      meaning: "Well-fed. Leveraged or sugar-rush decisions are feeding it.",
      tip: "A patient pass or a clean save next turn shrinks it noticeably.",
    },
    engorged: {
      band: "engorged",
      meaning: "Engorged. Recent calls have been a feast.",
      tip: "Two disciplined choices back-to-back and it'll start to deflate.",
    },
  },
};

/**
 * Task #28 — per-advisor "tip" lines. Same meaning the player would
 * absorb either way; just delivered in the chosen advisor's voice.
 * Magnus = mercantile (chest, till, ledger, sliver). Maeve = elemental/
 * weaving (ember, tide, thread, garden, weather).
 */
export const ADVISOR_TIPS: Record<RoyalAdvisorId, Record<AgeBand, Record<ImpulseMoodBand, string>>> = {
  magnus: {
    "10-13": {
      sleepy: "Saving a little, even once, keeps it sleepy.",
      stirring: "One careful swipe and it'll yawn right back to sleep.",
      hungry: "A save or a 'wait and see' choice next turn shrinks it quickly.",
      engorged: "Two patient choices in a row and it starts to slim down.",
    },
    "14-17": {
      sleepy: "Keep saving a sliver here and there — it stays bored.",
      stirring: "Pick the patient option once and it'll settle again.",
      hungry: "A clean save or a passed-on temptation will trim it down.",
      engorged: "Two disciplined swipes in a row is usually enough to deflate it.",
    },
    "18-20": {
      sleepy: "Steady saving keeps it dozing. Boring is the goal.",
      stirring: "One deliberate, low-risk choice and it loses interest.",
      hungry: "A patient pass or a clean save next turn shrinks it noticeably.",
      engorged: "Two disciplined choices back-to-back and it'll start to deflate.",
    },
  },
  maeve: {
    "10-13": {
      sleepy: "A small seed saved, and the ember stays low. Notice that.",
      stirring: "One patient breath of a swipe and the tide goes out again.",
      hungry: "A pass, a save — the threads loosen and it shrinks.",
      engorged: "Two calm turns in a row and the storm starts to thin.",
    },
    "14-17": {
      sleepy: "A thread of savings here and there — the ember stays low.",
      stirring: "Pull the patient thread once and the weather settles.",
      hungry: "A calm pass and the tide carries it back. The pattern holds.",
      engorged: "Two patient choices, back to back — the storm loses its hunger.",
    },
    "18-20": {
      sleepy: "Steady, slow currents. Boredom is the gardener's friend.",
      stirring: "One deliberate, low-risk thread pulled — and the heat fades.",
      hungry: "A patient pass; the tide reverses faster than you'd expect.",
      engorged: "Two disciplined turns and the storm begins to unweave.",
    },
  },
};

export function impulseScoreToMessage(
  score: number,
  band: AgeBand,
  advisorId: RoyalAdvisorId = "magnus",
): ImpulseScoreMessage {
  const mood = scoreToMoodBand(score);
  const base = SCORE_MESSAGES[band][mood];
  return { ...base, tip: ADVISOR_TIPS[advisorId][band][mood] };
}

