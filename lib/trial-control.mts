// Frozen control from 5ca40c7dd666028de0cbb0d138f5bd11f5de80df. Do not edit authored content.
import type { SwipeEvent } from "../artifacts/gamifinancial/src/types/interactions";
const xp = 15;
const coin = 5;
export const CONTROL_FIRST_JOB: SwipeEvent[] = [
  {
    id: "arc-first-job-c1",
    speaker: "the-boss",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "🧾",
    arcId: "first-job",
    arcStep: 1,
    leftBranchKey: "end",
    rightBranchKey: "continue",
    cardText:
      "First paycheck just landed! Cash it and spend, or set up a savings split now?",
    leftLabel: "Cash & spend",
    rightLabel: "Set split",
    leftTone: "spend",
    rightTone: "save",
    leftOutcome: { cash: 15, mood: 8, savings: 0, opportunity: -3 },
    rightOutcome: { cash: 8, savings: 8, mood: 3, opportunity: 5 },
    leftConsequencePreview: "Cash +15, Mood +8",
    rightConsequencePreview: "Cash +8, Savings +8",
    leftAdvisorReaction: "Joyful. Brief. The lesson watches from the corner.",
    rightAdvisorReaction: "Hm. Decisions made once, kept forever. Cunning.",
    leftAdvisorReactionMaeve:
      "Bright. Brief. The lesson watches from the doorway.",
    rightAdvisorReactionMaeve:
      "There. A choice made once, woven in for good. Wise.",
    shortLesson:
      "Automating savings makes the right choice the default choice.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText:
          "You earned $20 helping out. Spend it all on a treat, or split half to your jar?",
        shortLesson: "A jar for every purpose makes saving feel like a game.",
      },
      "18-20": {
        cardText:
          "First paycheck cleared. Skip the autosave and spend, or set a 20% transfer rule today?",
        shortLesson: "Automation beats willpower for repeated decisions.",
      },
    },
  },
  {
    id: "arc-first-job-c2",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "🚌",
    arcId: "first-job",
    arcStep: 2,
    requiresBranchKey: "continue",
    leftBranchKey: "end",
    rightBranchKey: "continue",
    cardText:
      "Two weeks in: bus pass renewal is $40. Use payday cash or pull from your new savings?",
    leftLabel: "Tap savings",
    rightLabel: "Use payday",
    leftTone: "spend",
    rightTone: "neutral",
    leftOutcome: { savings: -10, cash: 0, mood: 1, risk: 3 },
    rightOutcome: { cash: -10, savings: 4, mood: 2, opportunity: 2 },
    leftConsequencePreview: "Savings -10, Risk +3",
    rightConsequencePreview: "Cash -10, Savings +4",
    leftAdvisorReaction:
      "Treating savings like a tap dries the well faster than expected.",
    rightAdvisorReaction:
      "Income covers the month. The chest stays sealed for proper storms.",
    leftAdvisorReactionMaeve:
      "Drawing from savings like a stream empties the source faster than you'd think.",
    rightAdvisorReactionMaeve:
      "The paycheck carries the month. The reserves wait, sealed, for real weather.",
    shortLesson:
      "Savings is for the unexpected — recurring bills come from income.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText:
          "Your weekly snack jar is empty. Refill from your savings jar or wait for next allowance?",
        shortLesson: "Savings jars stay full when only emergencies open them.",
      },
      "18-20": {
        cardText:
          "Routine $40 pass renewal. Pull from savings or stay on income?",
        shortLesson:
          "Recurring bills must live in operating budget, not the buffer.",
      },
    },
  },
  {
    id: "arc-first-job-c3",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "🦷",
    arcId: "first-job",
    arcStep: 3,
    requiresBranchKey: "continue",
    cardText:
      "A surprise dentist bill: $80. Your new savings has $90. Use it, or borrow and keep saving?",
    leftLabel: "Borrow $80",
    rightLabel: "Use savings",
    leftTone: "borrow",
    rightTone: "save",
    leftOutcome: { cash: 0, debt: 20, savings: 5, mood: -5, risk: 6 },
    rightOutcome: { savings: -20, cash: 5, mood: 6, health: 5, risk: -3 },
    leftConsequencePreview: "Debt +20, Risk +6",
    rightConsequencePreview: "Savings -20, Mood +6",
    leftAdvisorReaction:
      "Two strings, opposite directions. Interest sits in the middle, smiling.",
    rightAdvisorReaction:
      "Used as designed. Now we begin the quiet work of refilling.",
    leftAdvisorReactionMaeve:
      "Two threads pulled opposite ways. Interest hums in the middle, content.",
    rightAdvisorReactionMaeve:
      "Used as it was meant to be. Now the slow work of refilling begins.",
    shortLesson:
      "Emergency funds aren't really yours until you actually use them.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText:
          "Your bike tire popped. $20 to fix. You have $25 saved. Use it or borrow from a sibling?",
        shortLesson:
          "Saving is for the bumps. Use it, then start saving again.",
      },
      "18-20": {
        cardText:
          "Surprise $80 dental bill. $90 in your nascent emergency fund — use it or finance it?",
        shortLesson:
          "Use the buffer; refill it. Don't pay interest on top of having saved.",
      },
    },
  },
];
