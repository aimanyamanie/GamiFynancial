// Revision 19 (December 6, 2026): the Kingdom Journal.
//
// Sponsor feedback (meeting of November 30, 2026): after a story or a stretch of turns, ask
// the player what the most important thing was, by tapping a choice or in their own words,
// with a bigger reward for their own insight, so they think instead of only clicking.
//
// Design (research notes in docs/pilot-operations.md, revision 19):
// - Choices are built from the player's own moves, so each one links a choice to its result.
// - Writing your own words earns more than tapping (generation effect: Bertsch et al., 2007).
// - After the First Paycheck Story only, one choice is the pilot misconception "Saving has no
//   real downside" (9 of 25 pilot players held it). Picking a lure can teach the wrong idea
//   (Roediger & Marsh, 2005), but immediate feedback removes most of that cost (Butler &
//   Roediger, 2008), and naming then correcting a misconception helps learning (refutation
//   text, Schroeder & Kucera, 2022). So the lure appears once, where the player has just felt
//   the trade-off, and picking it always shows an immediate correction with their own numbers.
// - Strategy Reviews (every 5 Main Story turns) offer only true lessons from recent cards.

import type { TrialState } from "./trial-protocol.mjs";

export type JournalOption = {
  id: string;
  text: string;
  /** "insight" is a true lesson; "misconception" is the corrected lure. */
  kind: "insight" | "misconception";
};

export type JournalPrompt = {
  source: "quest" | "review";
  turn: number;
  question: string;
  options: JournalOption[];
  /** Shown when the misconception is picked: the refutation, in the player's numbers. */
  correction?: string;
  /** What is saved in the journal when the misconception is picked and corrected. */
  correctedText?: string;
};

export type JournalEntry = {
  turn: number;
  source: "quest" | "review";
  text: string;
  ownWords: boolean;
  corrected: boolean;
};

export const JOURNAL_REWARD = { pick: 10, ownWords: 25 } as const;
export const OWN_WORDS_MAX = 140;
export const MISCONCEPTION_ID = "saving-no-downside";

function loanOf(q: TrialState): number {
  return q.receipts.find((r) => r.id === "loan_advance")?.amount ?? 0;
}

function chose(q: TrialState, id: string): boolean {
  return q.choices.some((c) => c.choice_id === id);
}

/** True takeaways from this player's First Paycheck Story, most relevant first. */
export function questInsights(q: TrialState): JournalOption[] {
  const out: JournalOption[] = [];
  const loan = loanOf(q);
  const fee = Math.round(loan / 10);
  if (loan > 0 && chose(q, "borrow"))
    out.push({ id: "borrow-cost", kind: "insight", text: `Borrowing kept my savings, but it cost a ${fee}-coin fee and a debt.` });
  else if (loan > 0)
    out.push({ id: "short-cost-fee", kind: "insight", text: `My wallet and savings ran short, so the repair cost me a ${fee}-coin fee.` });
  else
    out.push({ id: "covered", kind: "insight", text: "I could pay for the repair without borrowing, so I avoided a fee and a debt." });
  if (chose(q, "defer"))
    out.push({ id: "card-not-smaller", kind: "insight", text: "Putting bills on a card doesn't make them smaller. I still owed 300." });
  if ((q.debt ?? 0) > 0)
    out.push({ id: "still-owe", kind: "insight", text: `I still owe ${q.debt}. Paying it off early makes next month easier.` });
  if (chose(q, "rebuild"))
    out.push({ id: "refill", kind: "insight", text: "Refilling savings after a surprise gets me ready for the next one." });
  if (chose(q, "reserve400"))
    out.push({ id: "trip-tradeoff", kind: "insight", text: "Skipping the trip cost me some fun, but it gave me a safety net for surprises." });
  if (chose(q, "reserve100"))
    out.push({ id: "trip-cost", kind: "insight", text: "The trip was fun, but it left only 100 coins for surprises." });
  if (chose(q, "pay_now"))
    out.push({ id: "bills-now", kind: "insight", text: "Paying bills right away meant nothing was hanging over me later." });
  out.push({ id: "late-money", kind: "insight", text: "Money that arrives later, like my phone sale, can't pay for today's surprise." });
  return out.slice(0, 3);
}

/** The prompt shown right after the First Paycheck Story. */
export function questJournalPrompt(q: TrialState, turn: number): JournalPrompt {
  const savedBig = chose(q, "reserve400");
  const options = [
    ...questInsights(q),
    { id: MISCONCEPTION_ID, kind: "misconception" as const, text: "Saving has no real downside." },
  ];
  // Fixed, non-first position for the lure, so it is never the default-looking choice.
  const ordered = [options[0], options[options.length - 1], ...options.slice(1, -1)];
  const correction = savedBig
    ? "Not quite. Saving does cost something now: you skipped the 300-coin weekend trip. The payoff came later, when a surprise hit and your savings were ready."
    : "Not quite. Saving does cost something now: saving 400 would have meant skipping the 300-coin trip. That cost buys you protection when a surprise hits.";
  return {
    source: "quest",
    turn,
    question: "What's the most important thing you learned from your first paycheck?",
    options: ordered,
    correction,
    correctedText: "Saving costs something now (less fun today), but it protects me when a surprise hits.",
  };
}

/** The prompt shown at a Strategy Review: true lessons from the player's recent cards. */
export function reviewJournalPrompt(recentLessons: string[], turn: number): JournalPrompt {
  const seen = new Set<string>();
  const options: JournalOption[] = [];
  for (const text of recentLessons) {
    const t = text.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    options.push({ id: `lesson-${options.length + 1}`, kind: "insight", text: t });
    if (options.length === 3) break;
  }
  return {
    source: "review",
    turn,
    question: `What's the most important thing you learned in your last ${Math.min(5, turn)} turns?`,
    options,
  };
}

/** Clean up a player's own words: trimmed, single spaces, capped length. */
export function cleanOwnWords(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, OWN_WORDS_MAX);
}

/** The journal entry and coin reward for an answer. */
export function answerJournal(
  prompt: JournalPrompt,
  answer: { optionId: string } | { ownWords: string },
): { entry: JournalEntry; coins: number } | null {
  if ("ownWords" in answer) {
    const text = cleanOwnWords(answer.ownWords);
    if (text.length < 3) return null;
    return {
      entry: { turn: prompt.turn, source: prompt.source, text, ownWords: true, corrected: false },
      coins: JOURNAL_REWARD.ownWords,
    };
  }
  const opt = prompt.options.find((o) => o.id === answer.optionId);
  if (!opt) return null;
  const corrected = opt.kind === "misconception";
  return {
    entry: {
      turn: prompt.turn,
      source: prompt.source,
      text: corrected ? prompt.correctedText ?? opt.text : opt.text,
      ownWords: false,
      corrected,
    },
    coins: JOURNAL_REWARD.pick,
  };
}

/** Keep only well-formed entries from a saved game (newest 50). */
export function sanitizeJournal(v: unknown): JournalEntry[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (e): e is JournalEntry =>
        !!e &&
        typeof e === "object" &&
        typeof (e as JournalEntry).text === "string" &&
        Number.isFinite((e as JournalEntry).turn) &&
        ((e as JournalEntry).source === "quest" || (e as JournalEntry).source === "review"),
    )
    .map((e) => ({
      turn: Math.max(0, Math.floor(e.turn)),
      source: e.source,
      text: cleanOwnWords(e.text),
      ownWords: !!e.ownWords,
      corrected: !!e.corrected,
    }))
    .slice(-50);
}
