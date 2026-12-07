import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { pool } from "@workspace/db";
import { batchSchema, startSchema, tokenHash, TrialError } from "./validation";
import type { TrialSession } from "../../../../lib/trial-protocol.mjs";
import {
  STORY_BUILD,
  expectedStoryBatch,
} from "../../../../lib/trial-story.mjs";

async function connect() {
  return await pool.connect();
}
type Client = Awaited<ReturnType<typeof connect>>;
async function transaction<T>(work: (c: Client) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const result = await work(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
async function participant(c: Client, token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token))
    throw new TrialError(401, "invalid_invitation");
  const { rows } = await c.query(
    "SELECT * FROM trial_tracking.participants WHERE token_hash=$1 FOR UPDATE",
    [await tokenHash(token)],
  );
  const p = rows[0];
  if (!p || p.revoked || p.data_excluded) throw new TrialError(401, "invalid_invitation");
  if (!p.eligibility_confirmed || !p.participation_agreed || !p.tracking_agreed)
    throw new TrialError(403, "participation_not_cleared");
  if (!p.is_test && process.env.TRIAL_ALLOW_STUDY !== "true")
    throw new TrialError(503, "study_not_open");
  if (!p.is_test) {
    const study = (await c.query('SELECT closed_at_utc FROM trial_tracking.studies WHERE study_id=$1', [p.study_id])).rows[0];
    if (!study || study.closed_at_utc) throw new TrialError(503, 'study_not_open');
  }
  return p;
}
function view(p: any, s: any): TrialSession {
  return {
    participant_id: p.participant_id,
    condition: p.condition,
    build_version: s.build_version,
    session_id: s.session_id,
    parent_session_id: s.parent_session_id,
    attempt_type: s.attempt_type,
    started_at_utc: s.started_at_utc.toISOString(),
    last_sequence: s.last_sequence,
    elapsed_ms: s.elapsed_ms,
    visible_elapsed_ms: s.visible_elapsed_ms,
    terminal_status: s.terminal_status,
    ended: !!s.ended_at_utc,
    checkpoint: s.checkpoint,
    is_test: p.is_test,
    replay_available: !!s.ended_at_utc && !!(s.survey_confirmed_at_utc ?? s.parent_session_id),
  };
}
export async function identify(token: string) {
  return transaction(async (c) => {
    const p = await participant(c, token);
    return {
      participant_id: p.participant_id,
      condition: p.condition,
      build_version: p.build_version,
      is_test: p.is_test,
    };
  });
}
export async function startAttempt(token: string, input: unknown) {
  const data = startSchema.parse(input);
  return transaction(async (c) => {
    const p = await participant(c, token);
    if (!p.is_test && p.build_version !== STORY_BUILD)
      throw new TrialError(409, "build_mismatch");
    const existing = await c.query(
      "SELECT * FROM trial_tracking.sessions WHERE participant_id=$1 AND (request_id=$2 OR ($3='first' AND attempt_type='first'))",
      [p.participant_id, data.request_id, data.attempt_type],
    );
    if (existing.rows[0]) {
      if (existing.rows[0].attempt_type !== data.attempt_type)
        throw new TrialError(409, "attempt_conflict");
      return { created: false, session: view(p, existing.rows[0]) };
    }
    let parent = null;
    if (data.attempt_type === "replay") {
      const first = await c.query(
        "SELECT * FROM trial_tracking.sessions WHERE participant_id=$1 AND attempt_type='first'",
        [p.participant_id],
      );
      if (
        !first.rows[0]?.ended_at_utc ||
        !first.rows[0]?.survey_confirmed_at_utc
      )
        throw new TrialError(409, "survey_confirmation_required");
      const active = await c.query(
        "SELECT 1 FROM trial_tracking.sessions WHERE participant_id=$1 AND ended_at_utc IS NULL",
        [p.participant_id],
      );
      if (active.rowCount) throw new TrialError(409, "attempt_already_active");
      parent = first.rows[0].session_id;
    }
    await c.query(
      "UPDATE trial_tracking.participants SET player_nickname=$2 WHERE participant_id=$1",
      [p.participant_id, data.nickname],
    );
    const { rows } = await c.query(
      "INSERT INTO trial_tracking.sessions(session_id,participant_id,parent_session_id,attempt_type,request_id,build_version) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",
      [
        randomUUID(),
        p.participant_id,
        parent,
        data.attempt_type,
        data.request_id,
        p.build_version,
      ],
    );
    const s = rows[0];
    const eventId = randomUUID();
    const payload = {
      event_id: eventId,
      event_sequence: 1,
      event_time_utc: s.started_at_utc.toISOString(),
      elapsed_ms: 0,
      visible_elapsed_ms: 0,
      event_type: "session_start",
    };
    await c.query(
      "INSERT INTO trial_tracking.events(event_id,session_id,event_sequence,payload) VALUES($1,$2,1,$3)",
      [eventId, s.session_id, payload],
    );
    if (parent) {
      const id = randomUUID();
      await c.query(
        "INSERT INTO trial_tracking.events(event_id,session_id,event_sequence,payload) VALUES($1,$2,2,$3)",
        [
          id,
          s.session_id,
          {
            ...payload,
            event_id: id,
            event_sequence: 2,
            event_type: "replay_start",
          },
        ],
      );
      s.last_sequence = 2;
      await c.query(
        "UPDATE trial_tracking.sessions SET last_sequence=2 WHERE session_id=$1",
        [s.session_id],
      );
    }
    return { created: true, session: view(p, s) };
  });
}
export async function readAttempt(token: string, sessionId: string) {
  return transaction(async (c) => {
    const p = await participant(c, token);
    const { rows } = await c.query(
      "SELECT * FROM trial_tracking.sessions WHERE session_id=$1 AND participant_id=$2",
      [sessionId, p.participant_id],
    );
    if (!rows[0]) throw new TrialError(404, "session_not_found");
    return view(p, rows[0]);
  });
}
export async function appendEvents(token: string, input: unknown) {
  const batch = batchSchema.parse(input);
  return transaction(async (c) => {
    const p = await participant(c, token);
    const { rows } = await c.query(
      "SELECT * FROM trial_tracking.sessions WHERE session_id=$1 AND participant_id=$2 FOR UPDATE",
      [batch.session_id, p.participant_id],
    );
    const s = rows[0];
    if (!s) throw new TrialError(404, "session_not_found");
    const stored = await c.query(
      "SELECT event_id,payload FROM trial_tracking.events WHERE session_id=$1 AND event_id=ANY($2::uuid[])",
      [s.session_id, batch.events.map((e) => e.event_id)],
    );
    const known = new Map(stored.rows.map((r) => [r.event_id, r.payload]));
    if (
      s.build_version === STORY_BUILD &&
      batch.events.some((e) => !known.has(e.event_id))
    ) {
      try {
        const narrative = batch.events.some(
          (e) =>
            [
              "choice_selected",
              "decision_view",
              "consequence_applied",
              "emergency_reached",
            ].includes(e.event_type) ||
            ["completed", "authored_early_exit"].includes(e.end_reason ?? ""),
        );
        const expected = narrative
          ? expectedStoryBatch(p.condition, s.checkpoint, batch.events)
          : { state: s.checkpoint, events: batch.events };
        const payloadOnly = (e: Record<string, unknown>) =>
          Object.fromEntries(
            Object.entries(e).filter(
              ([k]) =>
                ![
                  "event_id",
                  "event_sequence",
                  "event_time_utc",
                  "elapsed_ms",
                  "visible_elapsed_ms",
                ].includes(k),
            ),
          );
        if (
          !isDeepStrictEqual(expected.state, batch.checkpoint) ||
          !isDeepStrictEqual(
            expected.events.map((e) => payloadOnly(e)),
            batch.events.map((e) => payloadOnly(e)),
          )
        )
          throw new Error("mismatch");
      } catch {
        throw new TrialError(409, "story_transition_mismatch");
      }
    }
    let changed = false;
    for (const e of batch.events) {
      if (known.has(e.event_id)) {
        if (!isDeepStrictEqual(known.get(e.event_id), e))
          throw new TrialError(409, "event_id_conflict");
        continue;
      }
      if (e.event_sequence !== s.last_sequence + 1)
        throw new TrialError(409, "event_sequence_conflict");
      if (
        s.ended_at_utc &&
        !["form_opened", "technical_error"].includes(e.event_type)
      )
        throw new TrialError(409, "attempt_ended");
      if (
        e.elapsed_ms < s.elapsed_ms ||
        e.visible_elapsed_ms < s.visible_elapsed_ms
      )
        throw new TrialError(409, "clock_regression");
      if (
        p.condition === "A" &&
        ([
          e.cash_before,
          e.cash_after,
          e.reserves_before,
          e.reserves_after,
          e.debt_before,
          e.debt_after,
        ].some((v) => v != null) ||
          Object.keys(e.state_delta_json ?? {}).some(
            (k) => k !== "kingdom_stats",
          ))
      )
        throw new TrialError(400, "control_currency_undefined");
      if (e.end_reason === "authored_early_exit" && p.condition !== "A")
        throw new TrialError(400, "invalid_early_exit");
      if (e.cause_id) {
        const cause = await c.query(
          "SELECT 1 FROM trial_tracking.events WHERE session_id=$1 AND event_id=$2 AND payload->>'event_type'='choice_selected'",
          [s.session_id, e.cause_id],
        );
        if (!cause.rowCount) throw new TrialError(409, "unknown_choice_cause");
      }
      await c.query(
        "INSERT INTO trial_tracking.events(event_id,session_id,event_sequence,payload) VALUES($1,$2,$3,$4)",
        [e.event_id, s.session_id, e.event_sequence, e],
      );
      known.set(e.event_id, e);
      s.last_sequence = e.event_sequence;
      s.elapsed_ms = e.elapsed_ms;
      s.visible_elapsed_ms = e.visible_elapsed_ms;
      changed = true;
      if (e.event_type === "session_end") {
        s.end_reason = e.end_reason;
        s.ended_at_utc = new Date();
        s.terminal_elapsed_ms = e.elapsed_ms;
        s.terminal_visible_elapsed_ms = e.visible_elapsed_ms;
        s.terminal_status = (
          {
            completed: "completed",
            authored_early_exit: "completed",
            explicit_stop: "abandoned",
            time_limit: "timed_out",
            technical_failure: "technical_failure",
          } as const
        )[e.end_reason!];
      }
    }
    if (changed) {
      if (
        p.condition === "A" &&
        batch.checkpoint &&
        ([
          batch.checkpoint.cash,
          batch.checkpoint.reserves,
          batch.checkpoint.debt,
        ].some((v) => v !== null) ||
          batch.checkpoint.receipts.length ||
          batch.checkpoint.payments.length)
      )
        throw new TrialError(400, "control_currency_undefined");
      await c.query(
        "UPDATE trial_tracking.sessions SET last_sequence=$2,elapsed_ms=$3,visible_elapsed_ms=$4,checkpoint=$5,ended_at_utc=$6,terminal_status=$7,end_reason=$8,terminal_elapsed_ms=$9,terminal_visible_elapsed_ms=$10 WHERE session_id=$1",
        [
          s.session_id,
          s.last_sequence,
          s.elapsed_ms,
          s.visible_elapsed_ms,
          batch.checkpoint,
          s.ended_at_utc,
          s.terminal_status,
          s.end_reason,
          s.terminal_elapsed_ms,
          s.terminal_visible_elapsed_ms,
        ],
      );
      s.checkpoint = batch.checkpoint;
    }
    return {
      acknowledged_event_ids: batch.events.map((e) => e.event_id),
      session: view(p, s),
    };
  });
}
