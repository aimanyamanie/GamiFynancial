// Post-pilot revision (November 2026): the version B cash-flow storyline as a quest inside
// the full Money Kingdom game. The money logic is the frozen pilot engine (trial-story.mts,
// build cashflow-ab-v3) called unchanged; this module only adds presentation and the
// hand-off to kingdom scores, XP and coins. Each wording change below is traced to a pilot
// finding (see docs/pilot-operations.md, "Post-pilot revision").
import {
  beginStory,
  chooseStory,
  continueStory,
  feedback as pilotFeedback,
  previewAfter,
  storyCard,
} from "./trial-story.mjs";
import type { TrialState } from "./trial-protocol.mjs";

export const QUEST_BUILD = "cashflow-quest-v1";
/** The quest replaces this original three-card arc for ages 18–20 in the main game. */
export const QUEST_ARC_ID = "first-job";
export const QUEST_REPLACED_CARD_IDS = [
  "arc-first-job-c1",
  "arc-first-job-c2",
  "arc-first-job-c3",
] as const;
export const QUEST_AGE_BAND = "18-20";

export type QuestOption = { id: string; label: string; detail: string; longRun: string };
export type QuestCard = { title: string; text: string; options: QuestOption[] };

// Finding F1 (Q6: 9 of 25 pilot players chose "keeping money aside has no downside"; one
// player found savings vs borrowing confusing and asked how each option plays out in the
// long run). Every option now states its long-run effect, including the cost of saving.
const LONG_RUN: Record<string, string> = {
  reserve400:
    "Trade-off: 300 less to spend now (no trip), but a 400-coin safety net for surprises.",
  reserve100:
    "Trade-off: you get the trip, but only 100 coins saved if something goes wrong.",
  pay_now: "Long run: nothing left to pay later, but less cash in your wallet today.",
  defer: "Long run: you still owe the 300. Waiting does not make a bill smaller.",
  use_buffer:
    "Long run: no extra cost, but your savings shrink and need refilling before the next surprise.",
  borrow:
    "Long run: your savings stay full, but you must repay 385 (350 + 35 fee) by day 90.",
  rebuild: "Long run: your safety net grows again; any debt is still due by day 90.",
  repay: "Long run: less debt hanging over you, but your safety net stays smaller.",
};

export function startQuest(): TrialState {
  return beginStory("B").state;
}

// Revision 17 (November 30, 2026): the payday labels said "spend 200" / "spend 500" without
// saying what the money buys (the pilot showed that in a detail line the quest replaced with
// the trade-off). The labels now name the purchases.
const LABEL: Record<string, string> = {
  reserve400: "Save 400 · buy headphones (200)",
  reserve100: "Save 100 · headphones + trip (500)",
};

/** Long-run note that matches the player's actual situation. */
function longRunFor(id: string, state: TrialState): string {
  const shortfall = Math.max(0, 350 - (state.cash ?? 0) - (state.reserves ?? 0));
  // Wallet and savings cannot cover the repair: the rest is borrowed, so it is not free.
  if (id === "use_buffer" && shortfall > 0)
    return `Long run: your wallet and savings are used up, and you still borrow ${shortfall} (fee ${shortfall / 10}) to repay by day 90.`;
  // Nothing is owed: this option keeps cash in the wallet rather than repaying anything.
  if (id === "repay" && !state.debt)
    return "Long run: cash is ready for everyday needs, but your safety net stays smaller.";
  return LONG_RUN[id] ?? "";
}

// Revision 18 (sponsor feedback, November 30, 2026): "explain it in a fun, intuitive,
// relatable manner, no filler words". Story text and recap lines are shortened here; the
// pilot engine and its wording stay frozen in trial-story.mts.
function cardText(state: TrialState, pilotText: string): string {
  switch (state.stage) {
    case "payday":
      return "Payday! You earned 1,000 coins at the campus café. Friends want a weekend trip (300) and you want headphones (200). Your old phone sold for 200, but that money lands on day 14. How much do you save?";
    case "routine":
      return "Bills day: bus pass and phone plan, 300 coins. Pay now, or put it on a no-fee card and repay by day 90?";
    case "emergency":
      return "Crack! Your laptop screen breaks two days before a deadline. Repair: 350 coins, today. Your phone money isn't here yet. Borrowing adds a 10% fee, repaid by day 90.";
    case "recovery": {
      const borrowed = state.receipts.some((r) => r.id === "loan_advance");
      return `Your 200 phone money lands. ${borrowed ? "The 10% fee is now added to what you owe." : "You didn't borrow, so no fee."} ${
        state.debt ? `You owe ${state.debt} by day 90.` : "You owe nothing."
      } What do you do with your cash?`;
    }
    default:
      return pilotText;
  }
}

/** Shorter wording for each recap line (pilot line in, quest line out). */
export function tighten(line: string): string {
  const rules: [RegExp, string | ((...m: string[]) => string)][] = [
    [/^Payday: your wallet went from 1,000 to 400 because you moved 400 into savings and spent 200 on headphones\..*$/,
      "Payday: wallet 1,000 → 400. You saved 400 and bought headphones (200). No trip, but a bigger safety net."],
    [/^Payday: your wallet went from 1,000 to 400 because you moved 100 into savings and spent 500 on headphones and the trip\..*$/,
      "Payday: wallet 1,000 → 400. You saved 100 and spent 500 on headphones and the trip. Fun now, but a safety net 300 smaller."],
    [/^Bills: putting the 300 on the card.*$/, "Bills: the card kept your cash, but now you owe 300."],
    [/^Bills: paying the 300 straight away.*$/, "Bills: paid 300. Wallet down to 100, nothing left to pay."],
    [/^Repair: you borrowed all 350.*$/, "Repair: you borrowed all 350. Wallet and savings are safe, but the fee cost you 35."],
    [/^Repair: your wallet and savings were not enough, so you borrowed (\d+) and paid a (\d+)-coin fee\..*$/,
      (_m, loan, fee) => `Repair: wallet and savings ran short, so you borrowed ${loan} (fee ${fee}). Your earlier choices decided this.`],
    [/^Repair: your wallet and savings covered the full 350.*$/, "Repair: wallet and savings covered all 350. No loan, no fee."],
    [/^The 200 from your phone sale could not help.*$/, "Your 200 phone money came too late to help: it lands on day 14."],
    [/^Day 14: you put 100 back into savings, rebuilding your safety net\. You still owe (\d+) coins, due by day 90\.$/,
      (_m, d) => `Day 14: 100 back into savings. You still owe ${d} by day 90.`],
    [/^Day 14: you put 100 back into savings, rebuilding your safety net\.$/, "Day 14: 100 back into savings. Your safety net is growing again."],
    [/^Day 14: you kept your cash in your wallet\. You owe nothing\.$/, "Day 14: cash stays in your wallet. You owe nothing."],
    [/^Day 14: you paid back (\d+) coins and kept your savings\. You still owe (\d+) coins\.$/,
      (_m, r, d) => `Day 14: you repaid ${r} and kept your savings. You still owe ${d}.`],
    [/^Day 14: you paid back the (\d+) coins you owed\. You now owe nothing\.$/, (_m, r) => `Day 14: you repaid all ${r}. Debt-free!`],
    [/^The trade-off: saving has a cost\..*$/, "The trade-off: saving costs something. You skipped a 300-coin trip to keep 400 ready for surprises."],
    [/^The trade-off: spending felt good now.*$/, "The trade-off: the trip was fun, but only 100 coins were left for surprises."],
    [/^Savings vs borrowing:.*$/, "Savings vs borrowing: savings cost nothing extra but empty your safety net. Borrowing keeps your savings but adds a 10% fee and a debt."],
  ];
  for (const [re, out] of rules) {
    const m = line.match(re);
    if (m) return typeof out === "string" ? out : out(...m);
  }
  return line;
}

export function questCard(state: TrialState): QuestCard {
  const c = storyCard("B", state);
  return {
    title: c.title,
    text: cardText(state, c.text),
    options: c.options.map((o) => ({
      ...o,
      label: LABEL[o.id] ?? o.label,
      longRun: longRunFor(o.id, state),
    })),
  };
}

/** Wallet, savings and amount owed right after a choice (same helper as the pilot). */
export function questPreview(state: TrialState, choiceId: string) {
  return previewAfter(state, choiceId);
}

export function chooseQuest(state: TrialState, choiceId: string): TrialState {
  return chooseStory("B", state, choiceId, `quest-${state.stage}`).state;
}

export function continueQuest(state: TrialState): TrialState {
  return continueStory("B", state).state;
}

/** Pilot feedback lines, plus the explicit trade-off and savings-vs-borrowing lines (F1). */
export function questFeedback(state: TrialState): string[] {
  const lines = pilotFeedback("B", state);
  const last = state.choices.at(-1);
  if (!last) return lines;
  const extra: string[] = [];
  const payday = state.choices.find((c) => c.turn_id === "payday");
  if (payday && (last.turn_id === "payday" || state.screen === "summary"))
    extra.push(
      payday.choice_id === "reserve400"
        ? "The trade-off: saving has a cost. You gave up 300 coins of fun now (the trip) to have 400 ready for a surprise."
        : "The trade-off: spending felt good now, but it left only 100 coins ready for a surprise.",
    );
  if (state.choices.some((c) => c.turn_id === "emergency") &&
      (last.turn_id === "emergency" || state.screen === "summary"))
    extra.push(
      "Savings vs borrowing: using savings costs nothing extra but empties your safety net. Borrowing keeps your savings but adds a 10% fee and a debt you must repay later.",
    );
  return [...lines, ...extra].map(tighten);
}

/**
 * Revision 2 (after a play-through found the screens too long): only what is new after
 * one choice, instead of the pilot's running recap. Pilot wording is reused unchanged;
 * the trade-off line follows payday and the savings-vs-borrowing line follows the repair.
 */
export function questStepLines(before: TrialState, after: TrialState): string[] {
  const seen = new Set(pilotFeedback("B", before));
  const lines = pilotFeedback("B", after).filter((l) => !seen.has(l));
  const last = after.choices.at(-1);
  if (!last || after.choices.length !== before.choices.length + 1) return lines;
  const extra = questFeedback(after).filter((l) => !lines.includes(l) && !pilotFeedback("B", after).includes(l));
  if (last.turn_id === "payday") lines.push(...extra.filter((l) => l.startsWith("The trade-off:")));
  if (last.turn_id === "emergency") lines.push(...extra.filter((l) => l.startsWith("Savings vs borrowing:")));
  return lines.map(tighten);
}

export type ScoreItem = { ok: boolean; label: string; why: string };

// Finding F2 (pilot feedback "about the scoring part"; the end screen listed results
// without saying why they matter). Each scored item now explains itself, and the score
// is shown as a simple count.
export function questScore(state: TrialState): { items: ScoreItem[]; score: number; max: number } {
  const borrowed = state.receipts.some((r) => r.id === "loan_advance");
  const items: ScoreItem[] = [
    {
      ok: !borrowed,
      label: borrowed ? "You paid a borrowing fee" : "No borrowing fee",
      why: "A fee is money lost for nothing in return.",
    },
    {
      ok: !state.debt,
      label: state.debt ? `You still owe ${state.debt} coins` : "You owe nothing",
      why: "Debt has to be repaid from future pay, so it shrinks your next month.",
    },
    {
      ok: !!state.reserves,
      label: state.reserves
        ? `${state.reserves} coins saved for the next surprise`
        : "Your savings are empty",
      why: "Savings let you handle the next surprise without borrowing.",
    },
  ];
  return { items, score: items.filter((i) => i.ok).length, max: items.length };
}

export type QuestStatKey =
  | "health" | "cash" | "savings" | "debt" | "investment"
  | "business" | "risk" | "mood" | "opportunity";

// Finding F3 (game-like rating 4–5: A 38%, B 58%, target 70%). The quest now feeds the
// kingdom: scores, XP and coins move with the money outcome, like other events in the game.
// Mapping rules (kingdom scores are 0–100; debt and risk are "lower is better"):
//   savings  +8 if 200+ saved, +4 if some saved, -4 if empty
//   debt     -4 if nothing owed, +4 if up to 150 owed, +8 if more
//   risk     +5 if the player borrowed, -4 if not
//   mood     +6 if the player took the trip, +2 otherwise
//   cash     +3 if 100+ coins left in the wallet
export function questKingdomDelta(state: TrialState): Partial<Record<QuestStatKey, number>> {
  if (state.stage !== "complete") throw new Error("quest_not_complete");
  const borrowed = state.receipts.some((r) => r.id === "loan_advance");
  const trip = state.choices.some((c) => c.turn_id === "payday" && c.choice_id === "reserve100");
  const reserves = state.reserves ?? 0;
  const debt = state.debt ?? 0;
  const delta: Partial<Record<QuestStatKey, number>> = {
    savings: reserves >= 200 ? 8 : reserves > 0 ? 4 : -4,
    debt: debt === 0 ? -4 : debt <= 150 ? 4 : 8,
    risk: borrowed ? 5 : -4,
    mood: trip ? 6 : 2,
  };
  if ((state.cash ?? 0) >= 100) delta.cash = 3;
  return delta;
}

// Revision 13: the story also feeds the Impulse Monster (it did not before). Impulse
// choices (the trip, delaying the bill, borrowing) make it grow; saving choices shrink it.
// Same ±10 cap per turn as a Main Story card.
const IMPULSE_BY_CHOICE: Record<string, number> = {
  reserve400: -3,
  reserve100: 4,
  pay_now: -2,
  defer: 3,
  use_buffer: 0,
  borrow: 4,
  rebuild: -3,
  repay: -1,
};
export function questImpulseDelta(state: TrialState): number {
  const raw = state.choices.reduce((n, c) => n + (IMPULSE_BY_CHOICE[c.choice_id] ?? 0), 0);
  return Math.max(-10, Math.min(10, raw));
}

export function questLesson(state: TrialState): string {
  const { score } = questScore(state);
  return score === 3
    ? "Saving earlier gave you options later: you handled the surprise without fees or debt."
    : "Earlier choices shaped later options: a bigger safety net would have meant fewer fees and less debt.";
}
