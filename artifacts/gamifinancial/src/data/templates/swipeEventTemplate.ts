/**
 * Authoring template for a Phase 1 swipe event.
 *
 * Copy this file (or the SWIPE_EVENT_TEMPLATE constant below) when authoring
 * a new event. The content linter (scripts/lintContent.ts) will check:
 *   • prompt length ≤ SWIPE_PROMPT_MAX_CHARS (160)
 *   • each choice label ≤ SWIPE_CHOICE_LABEL_MAX_WORDS (4)
 *   • all 3 age bands (10-13 / 14-17 / 18-20) provided
 *   • no banned tier words ("epic", "legendary", "mythic", "exotic", …)
 *
 * The template uses the existing SwipeEvent shape for compatibility. Phase 1
 * will extend SwipeEvent with `lifeStage`, `arcId`, `arcStep`, `speaker`, and
 * `advisorReaction` — leave those fields out for now and add them when Phase 1
 * lands the schema bump.
 */
import type { SwipeEvent } from "../../types/interactions";

export const SWIPE_EVENT_TEMPLATE: SwipeEvent = {
  id: "swipe-template-id",
  kind: "swipe",
  icon: "✨",

  // ≤ 160 characters. 1–2 sentences. No setup like "Why this matters" — keep
  // education to the post-choice advisor reaction.
  cardText: "A short dramatic prompt that ends with a clear two-option dilemma.",

  // ≤ 4 words each. Verbs preferred ("Save it", "Spend now").
  leftLabel: "Decline",
  rightLabel: "Accept",

  // Stat deltas — keep the magnitude modest (typically ±5 to ±15).
  leftOutcome: { cash: 5, mood: -3 },
  rightOutcome: { cash: -10, mood: 8, risk: 5 },

  // One sentence shown after the choice. The lesson, in plain language.
  shortLesson: "One short, warm sentence that names the tradeoff in plain words.",

  // Reward range per age band:
  //   Explorer (10-13)  XP 10-20  / Coins 5-15
  //   Builder  (14-17)  XP 20-35  / Coins 10-25
  //   Analyst  (18-20)  XP 30-50  / Coins 15-35
  xpReward: 15,
  coinReward: 5,

  ageBandOverrides: {
    "10-13": {
      cardText: "The same dilemma, but framed for a 10-13 year-old.",
      shortLesson: "Plain-language takeaway for younger players.",
    },
    "14-17": {
      cardText: "The same dilemma, but framed for a 14-17 year-old.",
      shortLesson: "Slightly more nuance — bills, savings, peers.",
    },
    "18-20": {
      cardText: "The same dilemma, but framed for an 18-20 year-old.",
      shortLesson: "More technical vocabulary is OK here.",
    },
  },
};
