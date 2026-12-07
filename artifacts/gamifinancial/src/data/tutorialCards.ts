/**
 * v3 Task C — tutorial swipe cards.
 *
 * These two cards run inside `TutorialScreen` only. They are intentionally
 * NOT part of `SWIPE_EVENTS` so they cannot leak into the main pool,
 * `seenEventIds`, `pickNextSwipeEvent`, story-completion progress, or the
 * news / coin-catcher / strategy cadences. Both choices succeed — the goal
 * is to teach the swipe gesture and the immediate-feedback loop, not to
 * test the player.
 *
 * Authored per age band per the same 3-band requirement as `SWIPE_EVENTS`.
 * Linted by `contentLinter` via a dedicated pass.
 */
import type { SwipeEvent } from "../types/interactions";

export const TUTORIAL_CARDS: readonly SwipeEvent[] = [
  {
    id: "tutorial-letter",
    kind: "swipe",
    cardText: "A letter from the Royal Treasury arrives with 5 coins inside.",
    leftLabel: "Pocket it",
    rightLabel: "Drop in jar",
    leftOutcome: { cash: 5 },
    rightOutcome: { savings: 5 },
    shortLesson: "Small wins add up — every coin is a future choice.",
    xpReward: 0,
    coinReward: 0,
    speaker: "royal-advisor",
    leftAdvisorReaction: "Good — coin in hand is real. Spend it well later.",
    rightAdvisorReaction: "Nice habit. Tomorrow-you will thank today-you.",
    leftConsequencePreview: "Cash +5",
    rightConsequencePreview: "Savings +5",
    ageBandOverrides: {
      "10-13": {
        cardText: "A letter from the Royal Treasury arrives with 5 coins inside!",
        shortLesson: "Every coin you keep is one you can use later.",
      },
      "18-20": {
        cardText: "A treasury notice lands on your desk: a 5-coin rebate is yours.",
        shortLesson: "Tiny inflows compound when you actually keep them.",
      },
    },
  },
  {
    id: "tutorial-spare-coin",
    kind: "swipe",
    cardText: "You find a spare coin on the castle path. Plant it or buy a snack?",
    leftLabel: "Plant it",
    rightLabel: "Snack now",
    leftOutcome: { savings: 1, mood: 1 },
    rightOutcome: { cash: -1, mood: 2 },
    shortLesson: "Saved coins grow a savings shield. Spent coins feed today.",
    xpReward: 0,
    coinReward: 0,
    speaker: "royal-advisor",
    leftAdvisorReaction: "A small seed in the savings shield. Quietly powerful.",
    rightAdvisorReaction: "A small treat won't hurt. Just notice the trade.",
    leftConsequencePreview: "Savings +1, Mood +1",
    rightConsequencePreview: "Cash -1, Mood +2",
    ageBandOverrides: {
      "10-13": {
        cardText: "You find a spare coin on the path. Plant it or buy a snack?",
        shortLesson: "Saving builds a shield. Spending feels good now.",
      },
      "18-20": {
        cardText: "A loose coin on the path. Add to savings or treat yourself?",
        shortLesson: "Both are valid — the trick is naming the trade before you make it.",
      },
    },
  },
];

export const TUTORIAL_CARD_IDS = new Set(TUTORIAL_CARDS.map((c) => c.id));

export function isTutorialCardId(id: string): boolean {
  return id.startsWith("tutorial-");
}
