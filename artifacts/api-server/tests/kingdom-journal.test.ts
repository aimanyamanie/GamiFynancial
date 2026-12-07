import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseQuest, continueQuest, startQuest } from "../../../lib/cashflow-quest.mjs";
import {
  JOURNAL_REWARD,
  MISCONCEPTION_ID,
  OWN_WORDS_MAX,
  answerJournal,
  questInsights,
  questJournalPrompt,
  reviewJournalPrompt,
  sanitizeJournal,
} from "../../../lib/kingdom-journal.mjs";
import type { TrialState } from "../../../lib/trial-protocol.mjs";

const PATHS = ["reserve400", "reserve100"].flatMap((a) =>
  ["pay_now", "defer"].flatMap((b) =>
    ["use_buffer", "borrow"].flatMap((c) => ["rebuild", "repay"].map((d) => [a, b, c, d])),
  ),
);

function play(path: string[]): TrialState {
  let s = startQuest();
  path.forEach((id, i) => {
    s = chooseQuest(s, id);
    if (i < 3) s = continueQuest(s);
  });
  return s;
}

test("revision 19: every story path gets 3 true takeaways plus the corrected misconception", () => {
  for (const path of PATHS) {
    const q = play(path);
    const p = questJournalPrompt(q, 1);
    assert.equal(p.source, "quest");
    assert.equal(p.options.length, 4, path.join("/"));
    const lures = p.options.filter((o) => o.kind === "misconception");
    assert.equal(lures.length, 1);
    assert.equal(p.options[1].id, MISCONCEPTION_ID, "lure never first or last");
    assert.ok(p.correction && p.correction.startsWith("Not quite."));
    assert.match(p.correction!, /300-coin/);
    assert.equal(new Set(p.options.map((o) => o.id)).size, 4, "no duplicate options");
    // Facts in the takeaways match the story's numbers.
    const loan = q.receipts.find((r) => r.id === "loan_advance")?.amount ?? 0;
    const texts = questInsights(q).map((o) => o.text).join(" ");
    if (loan > 0) assert.ok(texts.includes(`${Math.round(loan / 10)}-coin fee`), texts);
    else assert.ok(texts.includes("without borrowing"), texts);
    if ((q.debt ?? 0) > 0 && !texts.includes("card")) assert.ok(texts.includes(`owe ${q.debt}`) || texts.includes("fee"), texts);
  }
});

test("revision 19: rewards favour the player's own words, and the lure is saved corrected", () => {
  const p = questJournalPrompt(play(["reserve100", "pay_now", "use_buffer", "rebuild"]), 1);
  const pick = answerJournal(p, { optionId: p.options[0].id })!;
  assert.equal(pick.coins, JOURNAL_REWARD.pick);
  assert.equal(pick.entry.ownWords, false);
  const own = answerJournal(p, { ownWords: "  Save first,   then spend.  " })!;
  assert.equal(own.coins, JOURNAL_REWARD.ownWords);
  assert.ok(JOURNAL_REWARD.ownWords > JOURNAL_REWARD.pick);
  assert.equal(own.entry.text, "Save first, then spend.");
  assert.equal(answerJournal(p, { ownWords: " a " }), null, "too short");
  assert.equal(answerJournal(p, { ownWords: "x".repeat(500) })!.entry.text.length, OWN_WORDS_MAX);
  const lure = answerJournal(p, { optionId: MISCONCEPTION_ID })!;
  assert.equal(lure.entry.corrected, true);
  assert.doesNotMatch(lure.entry.text, /no real downside/);
  assert.equal(answerJournal(p, { optionId: "nope" }), null);
});

test("revision 19: Strategy Review prompts use only true lessons, deduplicated", () => {
  const p = reviewJournalPrompt(["A lesson.", "A lesson.", "", "Second.", "Third.", "Fourth."], 5);
  assert.deepEqual(p.options.map((o) => o.text), ["A lesson.", "Second.", "Third."]);
  assert.ok(p.options.every((o) => o.kind === "insight"));
  assert.equal(p.correction, undefined);
  assert.match(p.question, /last 5 turns/);
});

test("revision 19: saved journals are cleaned on load", () => {
  assert.deepEqual(sanitizeJournal(undefined), []);
  const out = sanitizeJournal([
    { turn: 1, source: "quest", text: "ok", ownWords: true, corrected: false },
    { turn: "x", source: "quest", text: "bad" },
    { turn: 2, source: "other", text: "bad" },
  ]);
  assert.equal(out.length, 1);
});
