import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import type { Server } from "node:http";
import express from "express";
import { pool } from "@workspace/db";
import router from "../src/routes/trial";
import { tokenHash, eventSchema } from "../src/trial/validation";
import { TrialTracking } from "../../gamifinancial/src/services/trialTracking";
import {
  STORY_BUILD,
  beginStory,
  chooseStory,
  continueStory,
} from "../../../lib/trial-story.mjs";

// Run only against a migrated development DB. Every fixture is TEST-* and
// cleanup is restricted to the exact IDs created by this invocation.
const ids: string[] = [];
let server: Server;
let base: string;
before(async () => {
  const app = express();
  app.use(express.json());
  app.use("/api", router);
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/trial`;
});
after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await pool.query(
    "DELETE FROM trial_tracking.events WHERE session_id IN (SELECT session_id FROM trial_tracking.sessions WHERE participant_id=ANY($1::text[]))",
    [ids],
  );
  await pool.query(
    "DELETE FROM trial_tracking.sessions WHERE participant_id=ANY($1::text[]) AND parent_session_id IS NOT NULL",
    [ids],
  );
  await pool.query(
    "DELETE FROM trial_tracking.sessions WHERE participant_id=ANY($1::text[])",
    [ids],
  );
  await pool.query(
    "DELETE FROM trial_tracking.participants WHERE participant_id=ANY($1::text[]) AND is_test",
    [ids],
  );
  await pool.end();
});
async function fixture(condition = "A", cleared = true) {
  const id = "TEST-" + randomUUID();
  ids.push(id);
  const token = randomBytes(32).toString("base64url");
  await pool.query(
    `INSERT INTO trial_tracking.participants(participant_id,token_hash,condition,build_version,is_test,evaluator_type,eligibility_confirmed,participation_agreed,tracking_agreed) VALUES($1,$2,$3,'test-build',true,'expert',$4,$4,$4)`,
    [id, await tokenHash(token), condition, cleared],
  );
  return { id, token };
}
async function request(token: string, path: string, body?: unknown) {
  const response = await fetch(base + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: response.status,
    body: response.headers.get("content-type")?.includes("application/json")
      ? await response.json()
      : await response.text(),
  };
}
const start = (token: string, extra = {}) =>
  request(token, "/start", {
    nickname: "TestPlayer",
    attempt_type: "first",
    request_id: randomUUID(),
    ...extra,
  });
const event = (seq: number, extra = {}) => ({
  event_id: randomUUID(),
  event_sequence: seq,
  event_type: "decision_view",
  turn_id: "payday",
  event_time_utc: new Date().toISOString(),
  elapsed_ms: 100,
  visible_elapsed_ms: 50,
  ...extra,
});
const save = (
  token: string,
  sid: string,
  events: unknown[],
  checkpoint: unknown = null,
) => request(token, "/events", { session_id: sid, events, checkpoint });

test("tokens and consent are required; public participant/export routes do not exist", async () => {
  const p = await fixture("A", false);
  assert.equal((await start(p.token)).status, 403);
  assert.equal((await start("P001")).status, 401);
  assert.equal((await request(p.token, "/participants")).status, 404);
  const count = await pool.query(
    "SELECT count(*) FROM trial_tracking.sessions WHERE participant_id=$1",
    [p.id],
  );
  assert.equal(count.rows[0].count, "0");
});
test("concurrent first starts yield one attempt; assignment is server-owned", async () => {
  const p = await fixture();
  const results = await Promise.all([start(p.token), start(p.token)]);
  assert(results.every((r) => r.status === 200));
  assert.equal(
    results[0].body.session.session_id,
    results[1].body.session.session_id,
  );
  assert.equal((await start(p.token, { condition: "B" })).status, 400);
  const s = results[0].body.session;
  assert.equal(s.condition, "A");
  assert.equal(s.last_sequence, 1);
});
test("another token cannot access or append to a participant session", async () => {
  const a = await fixture(),
    b = await fixture();
  const s = (await start(a.token)).body.session;
  assert.equal(
    (await request(b.token, "/sessions/" + s.session_id)).status,
    404,
  );
  assert.equal((await save(b.token, s.session_id, [event(2)])).status, 404);
});
test("event retries are acknowledged once; conflicts and gaps are atomic", async () => {
  const p = await fixture();
  const s = (await start(p.token)).body.session;
  const e = event(2);
  assert.equal((await save(p.token, s.session_id, [e])).status, 200);
  assert.equal((await save(p.token, s.session_id, [e])).status, 200);
  assert.equal(
    (await save(p.token, s.session_id, [{ ...e, turn_id: "changed" }])).status,
    409,
  );
  assert.equal((await save(p.token, s.session_id, [event(4)])).status, 409);
  const result = await request(p.token, "/sessions/" + s.session_id);
  assert.equal(result.body.last_sequence, 2);
  const count = await pool.query(
    "SELECT count(*) FROM trial_tracking.events WHERE session_id=$1",
    [s.session_id],
  );
  assert.equal(count.rows[0].count, "2");
});
test("accepted choice is unique per turn; fabricated consequence causes are rejected", async () => {
  const p = await fixture();
  const s = (await start(p.token)).body.session;
  const e = event(2, { event_type: "choice_selected", choice_id: "save" });
  assert.equal((await save(p.token, s.session_id, [e])).status, 200);
  assert.equal(
    (
      await save(p.token, s.session_id, [
        event(3, { event_type: "choice_selected", choice_id: "spend" }),
      ])
    ).status,
    409,
  );
  assert.equal(
    (
      await save(p.token, s.session_id, [
        event(3, { event_type: "consequence_applied", cause_id: randomUUID() }),
      ])
    ).status,
    409,
  );
  assert.equal(
    (
      await save(p.token, s.session_id, [
        event(3, { event_type: "consequence_applied", cause_id: e.event_id }),
      ])
    ).status,
    200,
  );
});
test("A currency remains unavailable; authored early exit is completion", async () => {
  const p = await fixture();
  const s = (await start(p.token)).body.session;
  assert.equal(
    (await save(p.token, s.session_id, [event(2, { cash_after: 1000 })]))
      .status,
    400,
  );
  const end = event(2, {
    event_type: "session_end",
    end_reason: "authored_early_exit",
  });
  const r = await save(p.token, s.session_id, [end]);
  assert.equal(r.body.session.terminal_status, "completed");
  assert.equal((await save(p.token, s.session_id, [event(3)])).status, 409);
  assert.equal(
    (
      await save(p.token, s.session_id, [
        event(3, { event_type: "form_opened", elapsed_ms: 5000 }),
      ])
    ).status,
    200,
  );
  const db = await pool.query(
    "SELECT survey_confirmed_at_utc,terminal_elapsed_ms FROM trial_tracking.sessions WHERE session_id=$1",
    [s.session_id],
  );
  assert.equal(db.rows[0].survey_confirmed_at_utc, null);
  assert.equal(db.rows[0].terminal_elapsed_ms, 100);
});
test("B cash-flow schedule and checkpoint survive reload; replay requires verified survey", async () => {
  const p = await fixture("B");
  const s = (await start(p.token)).body.session;
  const choice = event(2, { event_type: "choice_selected", choice_id: "save" });
  const movement = {
    id: "invoice-1",
    amount: 100,
    due_stage: "recovery",
    status: "pending",
    cause_id: choice.event_id,
  };
  const state = {
    stage: "routine",
    cash: 600,
    reserves: 400,
    debt: 100,
    choices: [
      { turn_id: "payday", choice_id: "save", event_id: choice.event_id },
    ],
    pending_effects: [],
    receipts: [],
    payments: [movement],
  };
  const consequence = event(3, {
    event_type: "consequence_applied",
    cause_id: choice.event_id,
    cash_before: 1000,
    cash_after: 600,
    reserves_before: 0,
    reserves_after: 400,
    debt_before: 0,
    debt_after: 100,
    state_delta_json: { payments_before: [], payments_after: [movement] },
  });
  assert.equal(
    (await save(p.token, s.session_id, [choice, consequence], state)).status,
    200,
  );
  assert.deepEqual((await start(p.token)).body.session.checkpoint, state);
  assert.equal(
    (
      await save(
        p.token,
        s.session_id,
        [event(4, { event_type: "session_end", end_reason: "explicit_stop" })],
        state,
      )
    ).body.session.terminal_status,
    "abandoned",
  );
  const replay = { attempt_type: "replay", request_id: randomUUID() };
  assert.equal((await start(p.token, replay)).status, 409);
  await pool.query(
    "UPDATE trial_tracking.sessions SET survey_confirmed_at_utc=now() WHERE session_id=$1",
    [s.session_id],
  );
  const r = await start(p.token, replay);
  assert.equal(r.status, 200);
  assert.notEqual(r.body.session.session_id, s.session_id);
  assert.equal(r.body.session.parent_session_id, s.session_id);
  assert.equal(r.body.session.last_sequence, 2);
  assert.equal(
    (await start(p.token, replay)).body.session.session_id,
    r.body.session.session_id,
  );
});
test("ten-minute cutoff, clock bounds and unsafe free-text fields are validated", async () => {
  assert.equal(
    eventSchema.safeParse(event(2, { elapsed_ms: 20, visible_elapsed_ms: 21 }))
      .success,
    false,
  );
  assert.equal(
    eventSchema.safeParse(
      event(2, {
        event_type: "choice_selected",
        choice_id: "x",
        elapsed_ms: 600000,
      }),
    ).success,
    false,
  );
  assert.equal(
    eventSchema.safeParse(event(2, { email: "private@example.com" })).success,
    false,
  );
  const p = await fixture();
  const s = (await start(p.token)).body.session;
  const r = await save(p.token, s.session_id, [
    event(2, {
      event_type: "session_end",
      end_reason: "time_limit",
      elapsed_ms: 600000,
    }),
  ]);
  assert.equal(r.body.session.terminal_status, "timed_out");
});
class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  clear() {
    this.m.clear();
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
}
test("client preserves preallocated choice IDs across consequences and checkpoint", async () => {
  const p = await fixture("B");
  const client = new TrialTracking(p.token, new MemoryStorage(), base);
  await client.open("TestPlayer");
  const choiceId = randomUUID();
  await client.record(
    [
      {
        event_id: choiceId,
        event_type: "choice_selected",
        turn_id: "payday",
        choice_id: "save",
      },
      {
        event_type: "consequence_applied",
        cause_id: choiceId,
        cash_before: 1000,
        cash_after: 600,
        reserves_before: 0,
        reserves_after: 400,
      },
    ],
    {
      stage: "routine",
      cash: 600,
      reserves: 400,
      debt: 0,
      choices: [{ turn_id: "payday", choice_id: "save", event_id: choiceId }],
      pending_effects: [],
      receipts: [],
      payments: [],
    },
  );
  const session = await request(
    p.token,
    "/sessions/" + client.snapshot.session.session_id,
  );
  assert.equal(session.body.checkpoint.choices[0].event_id, choiceId);
  assert.equal(session.body.last_sequence, 3);
});
test("browser fetch is called without a tracker receiver", async () => {
  const p = await fixture();
  const browserLike: typeof fetch = function (this: unknown, input, init) {
    assert.equal(this, undefined);
    return fetch(input, init);
  };
  const client = new TrialTracking(
    p.token,
    new MemoryStorage(),
    base,
    browserLike,
  );
  await client.open("BrowserTest");
  assert.equal(client.snapshot.session.participant_id, p.id);
});

test("client survives lost acknowledgement, retries unchanged IDs and resumes checkpoint", async () => {
  const p = await fixture();
  const storage = new MemoryStorage();
  let lose = false;
  const flaky: typeof fetch = async (input, init) => {
    const response = await fetch(input, init);
    if (lose && String(input).endsWith("/events")) {
      lose = false;
      throw new Error("simulated lost response");
    }
    return response;
  };
  const client = new TrialTracking(p.token, storage, base, flaky);
  const initial = await client.open("TestPlayer");
  lose = true;
  await assert.rejects(() =>
    client.record([{ event_type: "decision_view", turn_id: "payday" }], null),
  );
  assert.equal(client.snapshot.queue.length, 1);
  const oldId = client.snapshot.queue[0].event_id;
  await client.flush();
  assert.equal(client.snapshot.queue.length, 0);
  const restored = new TrialTracking(p.token, storage, base);
  await restored.open("TestPlayer");
  assert.equal(
    restored.snapshot.session.session_id,
    initial.session.session_id,
  );
  const count = await pool.query(
    "SELECT count(*) FROM trial_tracking.events WHERE event_id=$1",
    [oldId],
  );
  assert.equal(count.rows[0].count, "1");
});
test("independent clients stay separate and unclosed sessions remain unknown", async () => {
  const a = await fixture(),
    b = await fixture("B");
  const ca = new TrialTracking(a.token, new MemoryStorage(), base),
    cb = new TrialTracking(b.token, new MemoryStorage(), base);
  await ca.open("SameNickname");
  await cb.open("SameNickname");
  assert.notEqual(
    ca.snapshot.session.session_id,
    cb.snapshot.session.session_id,
  );
  assert.notEqual(
    ca.snapshot.session.participant_id,
    cb.snapshot.session.participant_id,
  );
  assert.equal(ca.snapshot.session.terminal_status, "unknown");
});

for (const condition of ["A", "B"] as const)
  test(`${condition}: live story transitions persist, reject fabricated balances and survive retry/reload`, async () => {
    const p = await fixture(condition);
    await pool.query(
      "UPDATE trial_tracking.participants SET build_version=$2 WHERE participant_id=$1",
      [p.id, STORY_BUILD],
    );
    const storage = new MemoryStorage();
    let client = new TrialTracking(p.token, storage, base);
    await client.open("StoryTest");
    const init = beginStory(condition);
    await client.record(init.events, init.state);
    const sid = client.snapshot.session.session_id;
    const forged = structuredClone(init.state);
    forged.cash = 99999;
    const bad = await save(
      p.token,
      sid,
      [
        event(client.snapshot.session.last_sequence + 1, {
          event_type: "resume",
          elapsed_ms: 10000,
        }),
      ],
      forged,
    );
    assert.equal(bad.status, 409);
    assert.equal(bad.body.error, "story_transition_mismatch");
    const path =
      condition === "A"
        ? ["right", "right", "left"]
        : ["reserve100", "pay_now", "use_buffer", "repay"];
    for (const id of path) {
      let s = client.snapshot.session.checkpoint!;
      if (s.screen === "feedback") {
        const next = continueStory(condition, s);
        await client.record(next.events, next.state);
        s = next.state;
      }
      const result = chooseStory(condition, s, id, randomUUID());
      const sent = await client.record(result.events, result.state);
      // A lost acknowledgement can safely resend this exact financial transaction.
      const ack = await save(p.token, sid, sent, result.state);
      assert.equal(ack.status, 200);
      assert.deepEqual(ack.body.session.checkpoint, result.state);
      client = new TrialTracking(p.token, storage, base);
      await client.open("StoryTest");
      assert.deepEqual(client.snapshot.session.checkpoint, result.state);
    }
    assert.equal(client.snapshot.session.terminal_status, "completed");
    const s = client.snapshot.session.checkpoint!;
    if (condition === "B") {
      assert.equal(s.cash, 35);
      assert.equal(s.reserves, 0);
      assert.equal(s.debt, 0);
    } else {
      assert.equal(s.cash, null);
      assert.equal(s.kingdom_stats!.debt, 45);
    }
    await assert.rejects(
      () => client.open("StoryTest", "replay"),
      /survey_confirmation_required/,
    );
    await pool.query(
      "UPDATE trial_tracking.sessions SET survey_confirmed_at_utc=now() WHERE session_id=$1",
      [sid],
    );
    const replay = await client.open("StoryTest", "replay");
    assert.notEqual(replay.session.session_id, sid);
    assert.equal(replay.session.parent_session_id, sid);
    assert.equal(replay.session.checkpoint, null);
  });
