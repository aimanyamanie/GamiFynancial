/**
 * Phase 4 — Financial advisor card pool.
 *
 * 12 unique advisors, each with a portrait emoji, a one-line guiding
 * principle authored per age band (3 bands × 12 = 36 voice lines), and
 * a small **qualitative or capped numeric** buff. Per design rule #5
 * (`MAX_ADVISOR_BUFF_FRACTION`) numeric buffs are capped at ±3% so no
 * combination of equipped advisors meaningfully dominates another.
 *
 * Naming intentionally avoids loot-tier language (rule #3). Each card is
 * "Advisor #N of 12" — no rare/epic/legendary anywhere.
 */
import type { AgeBand } from "./avatars";
import type { StatKey } from "./kingdomStats";
import { MAX_ADVISOR_BUFF_FRACTION } from "../config/designRules";

export type AdvisorBuffKind =
  | "xpFraction" // bonus to xp earned per swipe
  | "coinFraction" // bonus to coins earned per swipe
  | "statFraction"; // bonus fraction added to a single stat delta

export interface AdvisorBuff {
  kind: AdvisorBuffKind;
  /** Fraction in [-MAX_ADVISOR_BUFF_FRACTION, +MAX_ADVISOR_BUFF_FRACTION]. */
  fraction: number;
  /** Required when kind === "statFraction". */
  stat?: StatKey;
  /** Short flavor text shown in the Collection screen / equip chip. */
  flavor: string;
}

export interface AdvisorCard {
  id: string;
  name: string;
  emoji: string;
  /** One-line voice / catchphrase per age band. */
  principle: Record<AgeBand, string>;
  buff: AdvisorBuff;
}

const cap = (f: number): number =>
  Math.max(-MAX_ADVISOR_BUFF_FRACTION, Math.min(MAX_ADVISOR_BUFF_FRACTION, f));

export const ADVISOR_CARDS: readonly AdvisorCard[] = [
  {
    id: "compound-carl",
    name: "Compound Carl",
    emoji: "🧮",
    principle: {
      "10-13": "A little saved every week becomes a lot, faster than you'd guess.",
      "14-17": "Compounding turns small habits into large outcomes — quietly.",
      "18-20": "Start early and be patient: your money earns more on what it already earned.",
    },
    buff: { kind: "statFraction", stat: "savings", fraction: cap(0.03), flavor: "Choices that raise Savings raise it a little more." },
  },
  {
    id: "budget-beatrice",
    name: "Budget Beatrice",
    emoji: "📒",
    principle: {
      "10-13": "Knowing where your coins go is half the magic.",
      "14-17": "A budget isn't a cage — it's a plan with permission to spend.",
      "18-20": "Track every coin. Your budget shows where your money really goes.",
    },
    buff: { kind: "coinFraction", fraction: cap(0.02), flavor: "A few extra coins on every choice." },
  },
  {
    id: "index-indra",
    name: "Index Indra",
    emoji: "📈",
    principle: {
      "10-13": "Owning a slice of many things beats betting on one.",
      "14-17": "Spreading out smooths the bumps — and you still get the climb.",
      "18-20": "Don't put all your eggs in one basket. Spreading your money lowers your risk.",
    },
    buff: { kind: "statFraction", stat: "investment", fraction: cap(0.02), flavor: "Choices that raise Investment raise it a little more." },
  },
  {
    id: "emergency-eli",
    name: "Emergency Eli",
    emoji: "🛟",
    principle: {
      "10-13": "Keep a 'just in case' jar. Surprises are less scary with one.",
      "14-17": "A small reserve turns a crisis into an inconvenience.",
      "18-20": "Save three to six months of expenses, so a surprise doesn't become a crisis.",
    },
    buff: { kind: "statFraction", stat: "health", fraction: cap(0.02), flavor: "Kingdom Health drops a little less when a surprise hits." },
  },
  {
    id: "debt-dora",
    name: "Debt Dora",
    emoji: "✂️",
    principle: {
      "10-13": "Owe a friend a snack? Pay it back fast — keeps friends.",
      "14-17": "Pay the highest interest first. The math is on your side.",
      "18-20": "Debt can be useful, but if you ignore it, it keeps growing.",
    },
    buff: { kind: "statFraction", stat: "debt", fraction: cap(-0.03), flavor: "Debt rises a little slower." },
  },
  {
    id: "rate-rohan",
    name: "Rate Rohan",
    emoji: "🏦",
    principle: {
      "10-13": "Banks pay you to keep money there — not much, but real.",
      "14-17": "Interest works for you on savings and against you on borrowing.",
      "18-20": "If prices rise faster than your interest, your money is really shrinking.",
    },
    buff: { kind: "xpFraction", fraction: cap(0.02), flavor: "A little extra XP on every choice." },
  },
  {
    id: "patience-priya",
    name: "Patience Priya",
    emoji: "🕰️",
    principle: {
      "10-13": "Wait one sleep before buying. Half the time you won't.",
      "14-17": "The 24-hour rule turns wants into wants-you-actually-checked.",
      "18-20": "Wait a day before you buy. The cheapest choice is often the one you delay.",
    },
    buff: { kind: "statFraction", stat: "mood", fraction: cap(0.02), flavor: "Choices that lift Mood lift it a little more." },
  },
  {
    id: "hustle-hana",
    name: "Hustle Hana",
    emoji: "🛠️",
    principle: {
      "10-13": "A little side gig teaches more than a month of lessons.",
      "14-17": "Income streams beat income windfalls. Build the second one early.",
      "18-20": "Every new skill can become a new way to earn.",
    },
    buff: { kind: "statFraction", stat: "business", fraction: cap(0.03), flavor: "Choices that raise Business raise it a little more." },
  },
  {
    id: "tax-tomo",
    name: "Tax Tomo",
    emoji: "🧾",
    principle: {
      "10-13": "When you earn, a small share goes to keep the kingdom running.",
      "14-17": "Knowing your take-home matters more than knowing your gross.",
      "18-20": "Accounts with tax breaks, like a Roth IRA, help savings grow faster. Start early.",
    },
    buff: { kind: "coinFraction", fraction: cap(0.01), flavor: "A few extra coins over time." },
  },
  {
    id: "scam-spotter-sage",
    name: "Scam-Spotter Sage",
    emoji: "🔍",
    principle: {
      "10-13": "If it sounds too good, ask one more question before clicking.",
      "14-17": "Pressure to decide right now is the loudest red flag.",
      "18-20": "Scammers rush you. Slow down and check who is really asking.",
    },
    buff: { kind: "statFraction", stat: "risk", fraction: cap(-0.02), flavor: "Risk Level rises a little slower." },
  },
  {
    id: "goal-gita",
    name: "Goal Gita",
    emoji: "🎯",
    principle: {
      "10-13": "Name the thing you're saving for. It saves itself faster.",
      "14-17": "A specific goal beats a vague one — your brain plans differently.",
      "18-20": "A goal with a number and a date turns a wish into real savings.",
    },
    buff: { kind: "xpFraction", fraction: cap(0.01), flavor: "A little extra XP over time." },
  },
  {
    id: "opportunity-omar",
    name: "Opportunity Omar",
    emoji: "🗺️",
    principle: {
      "10-13": "Keep your eyes open — small chances stack into big ones.",
      "14-17": "Most opportunities arrive disguised as small inconveniences.",
      "18-20": "Good chances often hide in ordinary, boring moments.",
    },
    buff: { kind: "statFraction", stat: "opportunity", fraction: cap(0.03), flavor: "Choices that raise Opportunity raise it a little more." },
  },
] as const;

export const TOTAL_ADVISORS = ADVISOR_CARDS.length;

export const MAX_EQUIPPED_ADVISORS = 2;

const advisorMap = new Map(ADVISOR_CARDS.map((a) => [a.id, a]));

export function getAdvisor(id: string): AdvisorCard | undefined {
  return advisorMap.get(id);
}

/**
 * Pick the next advisor to award. If the player has remaining unique cards,
 * pick one uniformly from the remaining set. If they already own all 12,
 * we still pick one — `submitAdvisorPackOpen` handles duplicate conversion.
 */
export function pickAdvisorForPack(
  ownedIds: readonly string[],
  rng: () => number = Math.random,
  forceId?: string,
): AdvisorCard {
  // v3 Task C — `forceId` lets the onboarding tutorial pin the first advisor
  // pack to Compound Carl regardless of the random pool. After the forced
  // pick, normal weighted-unowned selection resumes.
  if (forceId) {
    const forced = advisorMap.get(forceId);
    if (forced) return forced;
  }
  const owned = new Set(ownedIds);
  const remaining = ADVISOR_CARDS.filter((a) => !owned.has(a.id));
  const pool = remaining.length > 0 ? remaining : ADVISOR_CARDS;
  const idx = Math.floor(rng() * pool.length);
  return pool[idx] ?? pool[0];
}

/** Coin value of a duplicate advisor when auto-converted. */
export { DUPLICATE_ADVISOR_COIN_VALUE } from "../config/designRules";
