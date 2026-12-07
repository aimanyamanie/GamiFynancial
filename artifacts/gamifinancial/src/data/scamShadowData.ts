/**
 * Phase 5 — Scam Shadow mini-game data.
 *
 * Five rounds of three options each. Exactly one option per round is the
 * scam; the player must tap it. Each scam has a `tell` — the one detail
 * that gives it away — surfaced in the round's feedback so the player
 * learns the heuristic, not just the answer.
 */

export interface ScamOffer {
  id: string;
  text: string;
  isScam: boolean;
  /** Why it's the scam (or "" if it isn't). Shown in feedback. */
  tell: string;
}

export interface ScamRound {
  id: string;
  prompt: string;
  offers: ScamOffer[];
}

export const SCAM_ROUNDS: ScamRound[] = [
  {
    id: "round-1",
    prompt: "Which message is the scam?",
    offers: [
      {
        id: "a",
        text: "Your bank: 'Statement ready in the app.'",
        isScam: false,
        tell: "",
      },
      {
        id: "b",
        text: "URGENT: confirm your SSN at this link to keep your account active.",
        isScam: true,
        tell: "Real banks never ask for your SSN through a link, and never use 'URGENT'.",
      },
      {
        id: "c",
        text: "Friend: 'Want to split the pizza?'",
        isScam: false,
        tell: "",
      },
    ],
  },
  {
    id: "round-2",
    prompt: "Which investment is the scam?",
    offers: [
      {
        id: "a",
        text: "Index fund averaging ~7% historically over decades.",
        isScam: false,
        tell: "",
      },
      {
        id: "b",
        text: "DM offer: guaranteed 25% returns every week, no risk.",
        isScam: true,
        tell: "'Guaranteed high returns with no risk' is the textbook scam line.",
      },
      {
        id: "c",
        text: "Government bond at 4% over 10 years.",
        isScam: false,
        tell: "",
      },
    ],
  },
  {
    id: "round-3",
    prompt: "Which job posting is the scam?",
    offers: [
      {
        id: "a",
        text: "Coffee shop: $15/hr, apply in person Saturday.",
        isScam: false,
        tell: "",
      },
      {
        id: "b",
        text: "$2000/week from home — pay $200 'training fee' to start.",
        isScam: true,
        tell: "Real jobs don't ask you to pay anything to start.",
      },
      {
        id: "c",
        text: "Internship at a local studio, posted on the school job board.",
        isScam: false,
        tell: "",
      },
    ],
  },
  {
    id: "round-4",
    prompt: "Which website link is the scam?",
    offers: [
      {
        id: "a",
        text: "shop.amazon.com/orders",
        isScam: false,
        tell: "",
      },
      {
        id: "b",
        text: "amaz0n-secure-login.co/verify",
        isScam: true,
        tell: "Misspelled domain ('amaz0n', '.co') plus a 'verify' page = phishing.",
      },
      {
        id: "c",
        text: "wikipedia.org/wiki/Money",
        isScam: false,
        tell: "",
      },
    ],
  },
  {
    id: "round-5",
    prompt: "Which message is the scam?",
    offers: [
      {
        id: "a",
        text: "Library: 'Your hold is ready for pickup.'",
        isScam: false,
        tell: "",
      },
      {
        id: "b",
        text: "Class group chat about the weekend plan.",
        isScam: false,
        tell: "",
      },
      {
        id: "c",
        text: "You won a $500 gift card! Send your card details to claim.",
        isScam: true,
        tell: "Any 'prize' that asks for payment info is bait.",
      },
    ],
  },
];
