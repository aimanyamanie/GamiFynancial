import type { DialogueScene } from "../../types/interactions";

export const IMPULSE_MONSTER_ROUNDS: DialogueScene[] = [
  {
    id: "impulse-round-1",
    kind: "dialogue",
    lines: [
      {
        characterId: "impulse-monster",
        text: "Hey, look at this shiny $40 gaming skin! You NEED it right now! 💸",
      },
      {
        characterId: "bank-wizard",
        text: "Hold on. You saved that $40 for your school trip next week.",
      },
    ],
    choices: [
      {
        text: "Walk away — my trip matters more than a skin.",
        statDelta: { savings: 5, mood: -2, risk: -5 },
        bossHpDelta: -1,
        nextLines: [
          {
            characterId: "impulse-monster",
            text: "Ugh! You resisted me... this time. 😤",
          },
        ],
        shortLesson: "Goals beat impulses. Every time.",
      },
      {
        text: "Grab it! I'll figure out the trip later.",
        statDelta: { savings: -8, mood: 3, risk: 5 },
        bossHpDelta: 0,
        nextLines: [
          {
            characterId: "impulse-monster",
            text: "Haha! Easy. Now your trip fund is empty. 😈",
          },
        ],
        shortLesson: "Impulse buys feel great now but cost you later.",
      },
      {
        text: "Ask if there's a cheaper version first.",
        statDelta: { savings: 2, mood: 1, risk: -2, opportunity: 3 },
        bossHpDelta: -1,
        nextLines: [
          {
            characterId: "bank-wizard",
            text: "Smart! Comparing options weakens the Impulse Monster's grip.",
          },
        ],
        shortLesson: "Pausing to compare is a superpower against impulse spending.",
      },
    ],
    ageBandOverrides: {
      "18-20": {
        lines: [
          {
            characterId: "impulse-monster",
            text: "Flash sale! Premium headphones at 40% off. Only 2 hours left! ⏰",
          },
          {
            characterId: "bank-wizard",
            text: "Your credit card bill is already high this month. Think carefully.",
          },
        ],
        choices: [
          {
            text: "Skip it — I'll wait for a planned purchase.",
            statDelta: { savings: 5, debt: -3, risk: -5 },
            bossHpDelta: -1,
            nextLines: [
              {
                characterId: "impulse-monster",
                text: "Disciplined buyer... you're hard to crack. 😤",
              },
            ],
            shortLesson: "Planned purchases prevent debt accumulation.",
          },
          {
            text: "Buy now, pay later — the deal is too good.",
            statDelta: { debt: 8, mood: 3, risk: 8 },
            bossHpDelta: 0,
            nextLines: [
              {
                characterId: "impulse-monster",
                text: "Another buy-now-pay-later victim. Interest incoming! 😈",
              },
            ],
            shortLesson: "'Pay later' always means 'pay more.'",
          },
          {
            text: "Check if my budget has room first.",
            statDelta: { savings: 2, mood: 1, risk: -3 },
            bossHpDelta: -1,
            nextLines: [
              {
                characterId: "bank-wizard",
                text: "Checking your budget first is peak financial discipline.",
              },
            ],
            shortLesson: "A budget is your defense against impulse decisions.",
          },
        ],
      },
    },
  },
  {
    id: "impulse-round-2",
    kind: "dialogue",
    lines: [
      {
        characterId: "impulse-monster",
        text: "Buy a $5 snack every day instead of packing lunch. It's only $5! 🍔",
      },
      {
        characterId: "bank-wizard",
        text: "Hmm... $5 a day for a year is $1,825. That's serious money.",
      },
    ],
    choices: [
      {
        text: "I'll pack lunch — small savings add up!",
        statDelta: { cash: 5, savings: 5, mood: -1, health: 3 },
        bossHpDelta: -1,
        nextLines: [
          {
            characterId: "impulse-monster",
            text: "No! You figured out my trick! 😫",
          },
        ],
        shortLesson: "Small daily saves compound into huge yearly amounts.",
      },
      {
        text: "It's just $5, I'll keep buying.",
        statDelta: { cash: -5, savings: -3, mood: 2 },
        bossHpDelta: 0,
        nextLines: [
          {
            characterId: "impulse-monster",
            text: "That's right, it's 'just' $5... times 365! 😈",
          },
        ],
        shortLesson: "The 'latte factor' — tiny leaks sink big ships.",
      },
      {
        text: "I'll bring lunch 3 days, treat myself 2 days.",
        statDelta: { cash: 3, savings: 3, mood: 2, health: 2 },
        bossHpDelta: -1,
        nextLines: [
          {
            characterId: "bank-wizard",
            text: "Balance! You save money AND enjoy life. The Monster hates that.",
          },
        ],
        shortLesson: "Balance beats extremes — save often, enjoy sometimes.",
      },
    ],
    ageBandOverrides: {
      "10-13": {
        lines: [
          {
            characterId: "impulse-monster",
            text: "Buy candy every day at school! It's only a dollar! 🍬",
          },
          {
            characterId: "bank-wizard",
            text: "A dollar a day for a school year... that's $180!",
          },
        ],
      },
    },
  },
  {
    id: "impulse-round-3",
    kind: "dialogue",
    lines: [
      {
        characterId: "impulse-monster",
        text: "Your friend just bought the newest phone. You HAVE to upgrade too! 📱",
      },
      {
        characterId: "bank-wizard",
        text: "Your current phone works perfectly fine. Is this need or want?",
      },
    ],
    choices: [
      {
        text: "My phone works fine. I'll wait for a real need.",
        statDelta: { savings: 5, mood: -2, risk: -5, health: 3 },
        bossHpDelta: -1,
        nextLines: [
          {
            characterId: "impulse-monster",
            text: "Nooo! You told needs from wants! My greatest weakness! 💀",
          },
        ],
        shortLesson: "Needs vs wants — the most powerful money skill.",
      },
      {
        text: "I need the upgrade — everyone has one!",
        statDelta: { cash: -10, debt: 8, mood: 5, risk: 5 },
        bossHpDelta: 0,
        nextLines: [
          {
            characterId: "impulse-monster",
            text: "Peer pressure is my best friend! Welcome to debt. 😈",
          },
        ],
        shortLesson: "Keeping up with friends is a trap that feeds debt.",
      },
      {
        text: "I'll start a savings goal and upgrade later.",
        statDelta: { savings: 3, mood: 1, opportunity: 5 },
        bossHpDelta: -1,
        nextLines: [
          {
            characterId: "bank-wizard",
            text: "A savings goal turns a want into a planned purchase. Brilliant!",
          },
        ],
        shortLesson: "Saving toward a goal makes you patient and powerful.",
      },
    ],
    ageBandOverrides: {
      "18-20": {
        lines: [
          {
            characterId: "impulse-monster",
            text: "New car lease deal! $0 down, only $400/month. You deserve it! 🚗",
          },
          {
            characterId: "bank-wizard",
            text: "That's $19,200 over 4 years — for a car you won't own.",
          },
        ],
        choices: [
          {
            text: "I'll keep my current car and invest the difference.",
            statDelta: { savings: 5, investment: 5, risk: -5 },
            bossHpDelta: -1,
            nextLines: [
              {
                characterId: "impulse-monster",
                text: "An investor instead of a leaser?! You're impossible! 💀",
              },
            ],
            shortLesson: "Investing the difference beats lifestyle inflation.",
          },
          {
            text: "Sign me up — I need a new ride.",
            statDelta: { debt: 12, mood: 5, risk: 8, cash: -5 },
            bossHpDelta: 0,
            nextLines: [
              {
                characterId: "impulse-monster",
                text: "4 years of payments for something you'll never own. Delicious. 😈",
              },
            ],
            shortLesson: "Leases cost more than ownership over time.",
          },
          {
            text: "Save up for 6 months, then buy used.",
            statDelta: { savings: 3, cash: 2, opportunity: 3 },
            bossHpDelta: -1,
            nextLines: [
              {
                characterId: "bank-wizard",
                text: "Buying used with savings — maximum value, zero debt.",
              },
            ],
            shortLesson: "Delayed gratification + used purchases = financial freedom.",
          },
        ],
      },
    },
  },
];
