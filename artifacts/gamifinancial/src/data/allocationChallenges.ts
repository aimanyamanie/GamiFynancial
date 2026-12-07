import type { AllocationChallenge } from "../types/interactions";

export const ALLOCATION_CHALLENGES: AllocationChallenge[] = [
  {
    id: "alloc-budget-1",
    kind: "allocation",
    prompt: "You earned 100 coins this month. How will you split your budget?",
    budget: 100,
    xpReward: 20,
    coinReward: 10,
    shortLesson: "A balanced budget covers needs first, then saves for the future.",
    buckets: [
      {
        id: "needs",
        label: "Needs",
        emoji: "🏠",
        statKey: "cash",
        multiplier: 0.3,
        minThreshold: 20,
        penaltyDelta: { health: -5, mood: -5 },
      },
      {
        id: "wants",
        label: "Wants",
        emoji: "🎮",
        statKey: "mood",
        multiplier: 0.4,
      },
      {
        id: "savings",
        label: "Savings",
        emoji: "🏦",
        statKey: "savings",
        multiplier: 0.5,
        minThreshold: 10,
        penaltyDelta: { risk: 5 },
      },
      {
        id: "investing",
        label: "Investing",
        emoji: "📈",
        statKey: "investment",
        multiplier: 0.6,
      },
    ],
    ageBandOverrides: {
      "10-13": {
        prompt: "You got 100 coins for your birthday! Where will you put them?",
        shortLesson: "Smart kids save some, spend some, and grow some!",
        buckets: [
          {
            id: "needs",
            label: "Stuff I Need",
            emoji: "🎒",
            statKey: "cash",
            multiplier: 0.3,
            minThreshold: 20,
            penaltyDelta: { health: -5 },
          },
          {
            id: "wants",
            label: "Fun Stuff",
            emoji: "🎮",
            statKey: "mood",
            multiplier: 0.4,
          },
          {
            id: "savings",
            label: "Piggy Bank",
            emoji: "🐷",
            statKey: "savings",
            multiplier: 0.5,
          },
        ],
      },
      "18-20": {
        prompt: "Monthly salary: 100 coins after tax. Allocate your budget wisely.",
        shortLesson: "The 50/30/20 rule: 50% needs, 30% wants, 20% savings & investing.",
      },
    },
  },
  {
    id: "alloc-diversify-1",
    kind: "allocation",
    prompt: "Plant your investment seeds across the kingdom.",
    budget: 50,
    xpReward: 20,
    coinReward: 10,
    shortLesson: "Spreading investments reduces the risk of losing everything at once.",
    buckets: [
      {
        id: "stocks",
        label: "Stocks",
        emoji: "📊",
        statKey: "investment",
        multiplier: 0.8,
      },
      {
        id: "bonds",
        label: "Bonds",
        emoji: "📜",
        statKey: "savings",
        multiplier: 0.4,
      },
      {
        id: "cash-reserve",
        label: "Cash Reserve",
        emoji: "💵",
        statKey: "cash",
        multiplier: 0.3,
        minThreshold: 5,
        penaltyDelta: { risk: 8 },
      },
      {
        id: "business",
        label: "Business",
        emoji: "🏭",
        statKey: "business",
        multiplier: 0.6,
      },
    ],
    ageBandOverrides: {
      "10-13": {
        prompt: "You have 50 seeds. Plant them in different gardens!",
        shortLesson: "Don't plant all your seeds in one garden!",
        buckets: [
          {
            id: "stocks",
            label: "Growth Garden",
            emoji: "🌱",
            statKey: "investment",
            multiplier: 0.8,
          },
          {
            id: "bonds",
            label: "Safe Garden",
            emoji: "🛡️",
            statKey: "savings",
            multiplier: 0.4,
          },
          {
            id: "cash-reserve",
            label: "Coin Jar",
            emoji: "🏺",
            statKey: "cash",
            multiplier: 0.3,
          },
        ],
      },
      "18-20": {
        prompt: "Allocate $50k across asset classes for your portfolio.",
        shortLesson: "Modern portfolio theory: uncorrelated assets reduce volatility.",
      },
    },
  },
  {
    id: "alloc-storm-prep-1",
    kind: "allocation",
    prompt: "Dark clouds are forming. Prepare your kingdom for the storm.",
    budget: 60,
    xpReward: 20,
    coinReward: 10,
    shortLesson: "Preparation before a crisis is cheaper than recovery after one.",
    buckets: [
      {
        id: "cash-reserve",
        label: "Cash Reserve",
        emoji: "💰",
        statKey: "cash",
        multiplier: 0.4,
        minThreshold: 10,
        penaltyDelta: { health: -8, risk: 10 },
      },
      {
        id: "debt-paydown",
        label: "Debt Paydown",
        emoji: "⚔️",
        statKey: "debt",
        multiplier: -0.5,
      },
      {
        id: "diversify",
        label: "Diversify",
        emoji: "🌐",
        statKey: "investment",
        multiplier: 0.3,
      },
      {
        id: "fun",
        label: "Fun Upgrade",
        emoji: "🎪",
        statKey: "mood",
        multiplier: 0.3,
      },
    ],
    ageBandOverrides: {
      "10-13": {
        prompt: "A big storm is coming! How do you get ready?",
        shortLesson: "Being ready for bad weather means you won't get hurt!",
        buckets: [
          {
            id: "cash-reserve",
            label: "Emergency Coins",
            emoji: "🪙",
            statKey: "cash",
            multiplier: 0.4,
            minThreshold: 15,
            penaltyDelta: { health: -8 },
          },
          {
            id: "debt-paydown",
            label: "Pay Back",
            emoji: "✅",
            statKey: "debt",
            multiplier: -0.5,
          },
          {
            id: "fun",
            label: "Stay Happy",
            emoji: "😊",
            statKey: "mood",
            multiplier: 0.3,
          },
        ],
      },
      "18-20": {
        prompt: "Recession indicators flashing. Allocate your defensive budget.",
        shortLesson: "Liquidity and low leverage are your best recession shields.",
      },
    },
  },
];

export function getAllocationChallenge(id: string): AllocationChallenge | null {
  return ALLOCATION_CHALLENGES.find((c) => c.id === id) ?? null;
}
