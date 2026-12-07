import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  beginStory,
  continueStory,
  chooseStory,
  debtTotal,
  feedback,
  INITIAL_KINGDOM,
  storyCard,
} from "../../../lib/trial-story.mjs";
import { CONTROL_FIRST_JOB } from "../../../lib/trial-control.mjs";
import { getArcEvents } from "../../gamifinancial/src/data/swipeEvents";
import type { TrialState } from "../../../lib/trial-protocol.mjs";

function reconcile(s: TrialState) {
  assert.equal(s.debt, debtTotal(s));
  for (const n of [s.cash, s.reserves, s.debt])
    assert(Number.isInteger(n) && n! >= 0);
  const received = s.receipts
    .filter((r) => r.status === "received")
    .reduce((n, r) => n + r.amount, 0);
  const paid = s.payments
    .filter((p) => p.status === "paid")
    .reduce((n, p) => n + p.amount, 0);
  assert.equal(
    s.cash! + s.reserves!,
    1000 + received - paid,
    "money conservation",
  );
}
test("A snapshot exactly preserves original authored cards and age overrides", () => {
  assert.deepEqual(CONTROL_FIRST_JOB, getArcEvents("first-job"));
  assert.deepEqual(beginStory("A").state.kingdom_stats, INITIAL_KINGDOM);
});
for (const path of ["left", "right"].flatMap((a) =>
  ["left", "right"].flatMap((b) => ["left", "right"].map((c) => [a, b, c])),
)) {
  test(`A path ${path.join("/")} always shows all three cards`, () => {
    let s = beginStory("A").state;
    let result;
    for (const id of path) {
      if (s.screen === "feedback") s = continueStory("A", s).state;
      result = chooseStory("A", s, id, randomUUID());
      s = result.state;
      assert.equal(s.cash, null);
      assert.equal(s.reserves, null);
      assert.equal(s.debt, null);
      assert.deepEqual(s.payments, []);
      assert.deepEqual(s.receipts, []);
    }
    assert.equal(s.screen, "summary");
    assert.equal(s.choices.length, 3);
    assert.equal(result!.events.at(-1)!.end_reason, "completed");
    assert.equal(feedback("A", s).length, 3);
    assert.throws(() => chooseStory("A", s, "left", randomUUID()));
  });
}
for (const payday of ["reserve400", "reserve100"])
  for (const bill of ["pay_now", "defer"])
    for (const shock of ["use_buffer", "borrow"])
      for (const recovery of ["rebuild", "repay"]) {
        test(`B reconciles ${payday}/${bill}/${shock}/${recovery}`, () => {
          let s = beginStory("B").state;
          const choiceIds = new Set<string>();
          let emergencies = 0;
          for (const id of [payday, bill, shock, recovery]) {
            if (s.screen === "feedback") {
              const next = continueStory("B", s);
              s = next.state;
              emergencies += next.events.filter(
                (e) => e.event_type === "emergency_reached",
              ).length;
            }
            const eventId = randomUUID();
            choiceIds.add(eventId);
            const before = structuredClone(s);
            const input = s;
            const result = chooseStory("B", s, id, eventId);
            s = result.state;
            assert.deepEqual(
              input,
              before,
              "input checkpoint must not be mutated",
            );
            reconcile(s);
            for (const e of result.events.filter(
              (e) => e.event_type === "consequence_applied",
            )) {
              assert(choiceIds.has(e.cause_id!));
              assert.equal(
                e.debt_after,
                e
                  .state_delta_json!.payments_after!.filter(
                    (p) => p.status === "pending",
                  )
                  .reduce((n, p) => n + p.amount, 0),
              );
              const received =
                e
                  .state_delta_json!.receipts_after!.filter(
                    (r) => r.status === "received",
                  )
                  .reduce((n, r) => n + r.amount, 0) -
                e
                  .state_delta_json!.receipts_before!.filter(
                    (r) => r.status === "received",
                  )
                  .reduce((n, r) => n + r.amount, 0);
              const paid =
                e
                  .state_delta_json!.payments_after!.filter(
                    (p) => p.status === "paid",
                  )
                  .reduce((n, p) => n + p.amount, 0) -
                e
                  .state_delta_json!.payments_before!.filter(
                    (p) => p.status === "paid",
                  )
                  .reduce((n, p) => n + p.amount, 0);
              assert.equal(
                e.cash_after! +
                  e.reserves_after! -
                  e.cash_before! -
                  e.reserves_before!,
                received - paid,
              );
            }
            if (before.stage === "payday") {
              assert.equal(s.cash, 400);
              assert.equal(s.receipts[0].status, "pending");
            }
            if (before.stage === "routine") {
              assert.equal(s.cash, bill === "pay_now" ? 100 : 400);
              assert.equal(s.receipts[0].status, "pending");
              assert.equal(s.debt, bill === "pay_now" ? 0 : 300);
              assert.equal(storyCard("B", s).options.length, 2);
            }
            if (before.stage === "emergency") {
              const loan =
                shock === "borrow"
                  ? 350
                  : payday === "reserve100" && bill === "pay_now"
                    ? 150
                    : 0;
              assert.equal(
                s.receipts.find((r) => r.id === "loan_advance")?.amount ?? 0,
                loan,
              );
              assert.equal(
                s.payments.find((p) => p.id === "borrowing_fee")?.amount ?? 0,
                loan / 10,
              );
              assert.equal(s.receipts[0].status, "received");
              assert(s.pending_effects.every((p) => p.applied));
              assert.equal(
                s.payments.find((p) => p.id === "repair")!.amount,
                350,
              );
            }
            // Reloading the JSON checkpoint produces the identical next transition.
            if (s.screen === "feedback")
              assert.deepEqual(
                continueStory("B", JSON.parse(JSON.stringify(s))),
                continueStory("B", s),
              );
          }
          assert.equal(emergencies, 1);
          assert.equal(s.choices.length, 4);
          assert.equal(s.screen, "summary");
          assert(feedback("B", s).length >= 4);
          assert.throws(() => chooseStory("B", s, "repay", randomUUID()));
          assert.equal(
            s.receipts.filter((r) => r.id === "online_sale").length,
            1,
          );
        });
      }
test("a deferred bill changes debt, not cash; received sale cannot fund the earlier emergency", () => {
  let s = chooseStory(
    "B",
    beginStory("B").state,
    "reserve100",
    randomUUID(),
  ).state;
  s = continueStory("B", s).state;
  s = chooseStory("B", s, "pay_now", randomUUID()).state;
  s = continueStory("B", s).state;
  assert.equal(s.cash, 100);
  assert.equal(s.reserves, 100);
  assert.equal(s.receipts[0].status, "pending");
  const result = chooseStory("B", s, "use_buffer", randomUUID());
  assert.equal(
    result.state.receipts.find((r) => r.id === "loan_advance")!.amount,
    150,
  );
  assert.equal(result.state.cash, 200);
  assert.equal(result.state.debt, 165);
  const receipt = result.events.find(
    (e) =>
      e.state_delta_json?.receipts_before?.some(
        (r) => r.id === "online_sale" && r.status === "pending",
      ) &&
      e.state_delta_json.receipts_after?.some(
        (r) => r.id === "online_sale" && r.status === "received",
      ),
  );
  assert.equal(receipt!.cash_after! - receipt!.cash_before!, 200);
  const fee = result.events.at(-1)!;
  assert.equal(fee.cash_after, fee.cash_before);
  assert.equal(fee.debt_after! - fee.debt_before!, 15);
});
test("trial route bypasses ordinary GameProvider; story engine never writes normal progress", () => {
  const app = readFileSync(
    new URL("../../gamifinancial/src/App.tsx", import.meta.url),
    "utf8",
  );
  assert(app.indexOf('endsWith("/trial")') < app.lastIndexOf("<GameProvider>"));
  const engine = readFileSync(
    new URL("../../../lib/trial-story.mts", import.meta.url),
    "utf8",
  );
  assert(!/localStorage|GameContext|awardCoins|awardXp/.test(engine));
});
