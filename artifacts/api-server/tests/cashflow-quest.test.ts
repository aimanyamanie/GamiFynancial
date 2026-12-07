import { test } from "node:test";
import assert from "node:assert/strict";
import {
  QUEST_REPLACED_CARD_IDS,
  chooseQuest,
  continueQuest,
  questCard,
  questFeedback,
  questKingdomDelta,
  questImpulseDelta,
  questLesson,
  questScore,
  questStepLines,
  startQuest,
  tighten,
} from "../../../lib/cashflow-quest.mjs";
import {
  STORY_BUILD,
  beginStory,
  chooseStory,
  continueStory,
  debtTotal,
  feedback,
  storyCard,
} from "../../../lib/trial-story.mjs";
import { getArcEvents } from "../../gamifinancial/src/data/swipeEvents";
import type { TrialState } from "../../../lib/trial-protocol.mjs";

const STAT_KEYS = new Set([
  "health", "cash", "savings", "debt", "investment", "business", "risk", "mood", "opportunity",
]);
const PATHS = ["reserve400", "reserve100"].flatMap((a) =>
  ["pay_now", "defer"].flatMap((b) =>
    ["use_buffer", "borrow"].flatMap((c) => ["rebuild", "repay"].map((d) => [a, b, c, d])),
  ),
);

function conserve(s: TrialState) {
  assert.equal(s.debt, debtTotal(s));
  for (const n of [s.cash, s.reserves, s.debt]) assert(Number.isInteger(n) && n! >= 0);
  const received = s.receipts.filter((r) => r.status === "received").reduce((n, r) => n + r.amount, 0);
  const paid = s.payments.filter((p) => p.status === "paid").reduce((n, p) => n + p.amount, 0);
  assert.equal(s.cash! + s.reserves!, 1000 + received - paid, "money conservation");
}

function play(path: string[]) {
  let s = startQuest();
  const steps: { state: TrialState; lines: string[] }[] = [];
  path.forEach((id, i) => {
    s = chooseQuest(s, id);
    conserve(s);
    steps.push({ state: s, lines: questFeedback(s) });
    if (i < 3) s = continueQuest(s);
  });
  return { final: s, steps };
}

test("the pilot engine stays frozen and the quest reuses it unchanged", () => {
  assert.equal(STORY_BUILD, "cashflow-ab-v3");
  let q = startQuest();
  let p = beginStory("B").state;
  for (const id of ["reserve100", "defer", "borrow", "repay"]) {
    const qc = questCard(q);
    const pc = storyCard("B", p);
    assert.equal(qc.title, pc.title);
    assert.ok(qc.text.length > 40 && qc.text.length <= pc.text.length + 20, "story text is reworded, not padded (revision 18)");
    // Same options and details; only the payday labels are reworded (revision 17).
    assert.deepEqual(
      qc.options.map(({ longRun: _l, label: _b, ...o }) => o),
      pc.options.map(({ label: _b, ...o }) => o),
    );
    if (q.stage !== "payday") assert.deepEqual(qc.options.map((o) => o.label), pc.options.map((o) => o.label));
    q = chooseQuest(q, id);
    p = chooseStory("B", p, id, `quest-${p.stage}`).state;
    assert.deepEqual(q, p, "quest state must equal the pilot state");
    if (q.stage !== "complete") {
      q = continueQuest(q);
      p = continueStory("B", p).state;
    }
  }
});

test("the quest replaces exactly the original First Job arc, with the same rewards", () => {
  const arc = getArcEvents("first-job");
  assert.deepEqual(arc.map((c) => c.id), [...QUEST_REPLACED_CARD_IDS]);
  assert.equal(arc.reduce((n, c) => n + c.xpReward, 0), 45);
  assert.equal(arc.reduce((n, c) => n + c.coinReward, 0), 15);
});

for (const path of PATHS) {
  test(`quest path ${path.join("/")}: balances, feedback, score and kingdom hand-off`, () => {
    const { final, steps } = play(path);
    assert.equal(final.stage, "complete");
    assert.equal(final.screen, "summary");
    // Every pilot feedback line is kept (in its shorter revision-18 wording); the revision only adds lines (finding F1).
    for (const { state, lines } of steps) {
      const pilot = feedback("B", state).map(tighten);
      assert.deepEqual(lines.slice(0, pilot.length), pilot);
    }
    assert(steps[0].lines.some((l) => l.startsWith("The trade-off:")), "trade-off after payday");
    assert(steps[2].lines.some((l) => l.startsWith("Savings vs borrowing:")), "comparison after the repair");
    const summary = steps[3].lines;
    assert(summary.some((l) => l.startsWith("The trade-off:")));
    assert(summary.some((l) => l.startsWith("Savings vs borrowing:")));
    // Every option on every card states its long-run effect.
    let s = startQuest();
    path.forEach((id, i) => {
      for (const o of questCard(s).options) assert(o.longRun.length > 20, `long-run line for ${o.id}`);
      s = chooseQuest(s, id);
      if (i < 3) s = continueQuest(s);
    });
    // Explained score (finding F2).
    const { items, score, max } = questScore(final);
    assert.equal(max, 3);
    assert.equal(score, items.filter((i) => i.ok).length);
    for (const it of items) assert(it.why.length > 10);
    const borrowed = final.receipts.some((r) => r.id === "loan_advance");
    assert.equal(items[0].ok, !borrowed);
    assert.equal(items[1].ok, final.debt === 0);
    assert.equal(items[2].ok, (final.reserves ?? 0) > 0);
    // Kingdom hand-off (finding F3): known stat keys, small bounded changes.
    const delta = questKingdomDelta(final);
    for (const [k, v] of Object.entries(delta)) {
      assert(STAT_KEYS.has(k), k);
      assert(Number.isInteger(v) && Math.abs(v!) <= 8);
    }
    assert.equal(delta.risk, borrowed ? 5 : -4);
    assert.ok(questLesson(final).length > 20);
  });
}

test("worked examples: the careful path and the costly path", () => {
  const best = play(["reserve400", "pay_now", "use_buffer", "rebuild"]).final;
  assert.deepEqual(
    { cash: best.cash, reserves: best.reserves, debt: best.debt },
    { cash: 100, reserves: 250, debt: 0 },
  );
  assert.equal(questScore(best).score, 3);
  assert.deepEqual(questKingdomDelta(best), { savings: 8, debt: -4, risk: -4, mood: 2, cash: 3 });

  const costly = play(["reserve100", "defer", "borrow", "rebuild"]).final;
  assert.equal(costly.debt, 685); // 300 card + 350 loan + 35 fee
  assert.equal(questScore(costly).score, 1); // only "savings left" holds
  assert.equal(costly.reserves, 200); // borrowed instead of using savings, then put 100 back
  assert.deepEqual(questKingdomDelta(costly), { savings: 8, debt: 8, risk: 5, mood: 6, cash: 3 });
});

test("revision 2: each step shows only what is new, with no running recap", () => {
  for (const path of PATHS) {
    let s = startQuest();
    const shown: string[] = [];
    path.forEach((id, i) => {
      const next = chooseQuest(s, id);
      const lines = questStepLines(s, next);
      assert(lines.length >= 1 && lines.length <= 3, `${path.join("/")} step ${i + 1}: ${lines.length} lines`);
      for (const l of lines) assert(!shown.includes(l), `repeated line: ${l}`);
      shown.push(...lines);
      if (i === 0) assert(lines.some((l) => l.startsWith("The trade-off:")));
      if (i === 2) assert(lines.some((l) => l.startsWith("Savings vs borrowing:")));
      // Every pilot line is still shown once over the whole quest.
      s = i < 3 ? continueQuest(next) : next;
    });
    for (const l of feedback("B", s)) assert(shown.includes(tighten(l)), `pilot line missing: ${l}`);
  }
});

test("revision 13: impulse choices feed the Impulse Monster, saving shrinks it", () => {
  const careful = play(["reserve400", "pay_now", "use_buffer", "rebuild"]).final;
  const costly = play(["reserve100", "defer", "borrow", "repay"]).final;
  assert.equal(questImpulseDelta(careful), -8);
  assert.equal(questImpulseDelta(costly), 10);
  for (const path of PATHS) {
    const d = questImpulseDelta(play(path).final);
    assert(Number.isInteger(d) && Math.abs(d) <= 10);
  }
});

test("the kingdom hand-off is refused before the quest ends", () => {
  assert.throws(() => questKingdomDelta(startQuest()), /quest_not_complete/);
});

test("revision 17: payday labels name the purchases; long-run notes match the situation", () => {
  const pay = questCard(startQuest()).options.map((o) => o.label);
  assert.deepEqual(pay, ["Save 400 · buy headphones (200)", "Save 100 · headphones + trip (500)"]);
  // Saved 100 and paid the bills: wallet 100 + savings 100 cannot cover the 350 repair.
  let s = continueQuest(chooseQuest(startQuest(), "reserve100"));
  s = continueQuest(chooseQuest(s, "pay_now"));
  const buffer = questCard(s).options.find((o) => o.id === "use_buffer")!;
  assert.match(buffer.longRun, /borrow 150 \(fee 15\)/);
  assert.doesNotMatch(buffer.longRun, /no extra cost/);
  // Saved 400 and deferred: the repair is covered, so no borrowing.
  let t = continueQuest(chooseQuest(startQuest(), "reserve400"));
  t = continueQuest(chooseQuest(t, "defer"));
  assert.match(questCard(t).options.find((o) => o.id === "use_buffer")!.longRun, /no extra cost/);
  // Owing nothing on day 14: the second option keeps cash, so no talk of debt.
  t = continueQuest(chooseQuest(continueQuest(chooseQuest(continueQuest(chooseQuest(startQuest(), "reserve400")), "pay_now")), "use_buffer"));
  const keep = questCard(t).options.find((o) => o.id === "repay")!;
  assert.equal(keep.label, "Keep cash available");
  assert.doesNotMatch(keep.longRun, /debt/);
});

test("revision 18: every pilot recap line has a shorter quest version", () => {
  for (const path of PATHS) {
    let s = startQuest();
    path.forEach((id, i) => {
      s = chooseQuest(s, id);
      for (const l of feedback("B", s)) {
        const t = tighten(l);
        assert.notEqual(t, l, `not shortened: ${l}`);
        assert.ok(t.length < l.length, `longer than the pilot line: ${t}`);
      }
      if (i < 3) s = continueQuest(s);
    });
  }
});
