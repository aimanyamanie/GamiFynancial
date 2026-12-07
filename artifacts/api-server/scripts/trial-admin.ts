// Shell-only researcher operations: no public participant list/export endpoint.
import { randomBytes, randomInt } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "@workspace/db";
import { tokenHash } from "../src/trial/validation";
import { STORY_BUILD } from "../../../lib/trial-story.mjs";
import { scoreLearning } from "../../../lib/trial-forms.mjs";
const [command, arg, extra] = process.argv.slice(2);
const privateDir = path.resolve(".local/trial-private");
const csv = (rows: Record<string, unknown>[], keys: string[]) =>
  [
    keys.join(","),
    ...rows.map((r) =>
      keys
        .map((k) => {
          const v = r[k];
          let s =
            v == null
              ? ""
              : typeof v === "object"
                ? JSON.stringify(v)
                : String(v);
          if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    ),
  ].join("\r\n") + "\r\n";
try {
  await mkdir(privateDir, { recursive: true, mode: 0o700 });
  if (command === "allocation") {
    throw new Error("Use trial:manage init; the database preserves a single concealed allocation sequence.");
  } else if (command === "invite-test" || command === "invite-pending-test") {
    if (
      !/^TEST-[A-Za-z0-9_-]+$/.test(arg ?? "") ||
      !["A", "B"].includes(extra ?? "")
    )
      throw new Error("Use invite-test TEST-code A|B");
    const token = randomBytes(32).toString("base64url");
    await pool.query(
      `INSERT INTO trial_tracking.participants(participant_id,token_hash,condition,build_version,is_test,evaluator_type,eligibility_confirmed,participation_agreed,tracking_agreed) VALUES($1,$2,$3,$4,true,'expert',$5,$5,$5)`,
      [arg, await tokenHash(token), extra, STORY_BUILD, command === "invite-test"],
    );
    await writeFile(
      path.join(privateDir, `${arg}.json`),
      JSON.stringify({ participant_id: arg, condition: extra, token }, null, 2),
      { flag: "wx", mode: 0o600 },
    );
    console.log(
      "Test invitation saved privately; excluded from study exports.",
    );
  } else if (command === "confirm-survey") {
    throw new Error("Use trial-review-form.ts with the actual matching post-form response; timestamp-only confirmation is disabled.");
  } else if (command === "export") {
    const client = await pool.connect();
    try {
      await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const p = (
        await client.query(
          "SELECT participant_id,condition,build_version,evaluator_type,eligibility_confirmed,prior_finance_learning,invited_at_utc,revoked FROM trial_tracking.participants WHERE NOT is_test AND NOT data_excluded",
        )
      ).rows;
      const sessions = (
        await client.query(
          "SELECT s.*,p.condition,p.evaluator_type,p.eligibility_confirmed,p.prior_finance_learning FROM trial_tracking.sessions s JOIN trial_tracking.participants p USING(participant_id) WHERE NOT p.is_test AND NOT p.data_excluded ORDER BY s.started_at_utc",
        )
      ).rows;
      const events = (
        await client.query(
          "SELECT e.*,s.participant_id,p.condition,s.build_version,s.attempt_type,s.parent_session_id FROM trial_tracking.events e JOIN trial_tracking.sessions s USING(session_id) JOIN trial_tracking.participants p ON p.participant_id=s.participant_id WHERE NOT p.is_test AND NOT p.data_excluded ORDER BY e.session_id,e.event_sequence",
        )
      ).rows;
      const reviews = (await client.query("SELECT r.* FROM trial_tracking.form_reviews r JOIN trial_tracking.participants p USING(participant_id) WHERE NOT p.is_test AND NOT p.data_excluded ORDER BY r.submitted_at_utc,r.reviewed_at_utc")).rows;
      await client.query("COMMIT");
      const eventRows = events.map((e) => ({
        ...e.payload,
        participant_id: e.participant_id,
        condition: e.condition,
        session_id: e.session_id,
        parent_session_id: e.parent_session_id,
        attempt_type: e.attempt_type,
        build_version: e.build_version,
        received_at_utc: e.received_at_utc.toISOString(),
      }));
      const eventKeys = [
        "event_id",
        "participant_id",
        "session_id",
        "parent_session_id",
        "attempt_type",
        "condition",
        "build_version",
        "event_sequence",
        "event_time_utc",
        "received_at_utc",
        "elapsed_ms",
        "visible_elapsed_ms",
        "event_type",
        "turn_id",
        "choice_id",
        "cash_before",
        "cash_after",
        "reserves_before",
        "reserves_after",
        "debt_before",
        "debt_after",
        "cause_id",
        "end_reason",
        "error_code",
        "state_delta_json",
        "visibility",
      ];
      const sessionRows = sessions.map((s) => {
        const es = eventRows.filter((e) => e.session_id === s.session_id);
        const ended = !!s.ended_at_utc;
        const gaps = es.some((e, i) => e.event_sequence !== i + 1);
        const answer = reviews.find(r=>r.stage==='post' && r.review_result==='accepted' && r.session_id===s.session_id)?.record.answers ?? {};
        return {
          participant_id: s.participant_id,
          first_session_id: s.parent_session_id ?? s.session_id,
          session_id: s.session_id,
          parent_session_id: s.parent_session_id,
          attempt_type: s.attempt_type,
          condition: s.condition,
          build_version: s.build_version,
          evaluator_type: s.evaluator_type,
          eligibility_confirmed: Number(s.eligibility_confirmed),
          prior_finance_learning: s.prior_finance_learning,
          started_at_utc: s.started_at_utc.toISOString(),
          duration_seconds: ended ? s.terminal_elapsed_ms / 1000 : null,
          visible_duration_seconds: ended
            ? s.terminal_visible_elapsed_ms / 1000
            : null,
          terminal_status: s.terminal_status,
          authored_early_exit: ended
            ? Number(s.end_reason === "authored_early_exit")
            : null,
          decisions_viewed: new Set(
            es
              .filter((e) => e.event_type === "decision_view")
              .map((e) => e.turn_id),
          ).size,
          emergency_reached: es.some(
            (e) => e.event_type === "emergency_reached",
          )
            ? 1
            : ended
              ? 0
              : null,
          replay_started: sessions.some(
            (r) => r.parent_session_id === s.session_id,
          )
            ? 1
            : null,
          logging_status: gaps || !ended ? "partial" : "complete",
          tracking_consent: "yes",
          evidence_source: "app_log",
          outside_help: answer.Q12 ?? null,
          explanation_text: answer.Q5 ?? null,
          explanation_score: scoreLearning(answer, "Q5"),
          tradeoff_text: answer.Q6 ?? null,
          tradeoff_score: scoreLearning(answer, "Q6"),
          bill_source_text: answer.Q7 ?? null,
          bill_source_score: scoreLearning(answer, "Q7"),
          refill_text: answer.Q8 ?? null,
          refill_score: scoreLearning(answer, "Q8"),
          learning_items_answered: (["Q5", "Q6", "Q7", "Q8"] as const).filter((k) => scoreLearning(answer, k) !== null).length,
          learning_items_correct: (["Q5", "Q6", "Q7", "Q8"] as const).filter((k) => scoreLearning(answer, k) === 1).length,
          game_like_rating: /^[1-5] /.test(answer.Q9 ?? "") ? Number(answer.Q9[0]) : null,
          play_again: answer.Q10 || null,
          feedback_text: answer.Q11 || null,
          reported_condition: answer.Q2 || null,
          assignment_match: answer.Q2 ? (answer.Q2 === s.condition ? "match" : "mismatch") : reviews.some(r=>r.participant_id===s.participant_id && r.stage==='post' && r.review_result==='version_mismatch') ? "mismatch" : "unresolved",
          self_reported_status: answer.Q3 || null,
          self_reported_time_band: answer.Q4 || null,
          device_type: answer.Q14 || null,
          technical_notes: answer.Q13 || null,
          timing_source: "client_elapsed",
          last_observed_elapsed_ms: s.elapsed_ms,
          form_submitted_at_utc:
            s.survey_confirmed_at_utc?.toISOString() ?? null,
        };
      });
      const keys = [
        "participant_id",
        "session_id",
        "first_session_id",
        "parent_session_id",
        "attempt_type",
        "evaluator_type",
        "eligibility_confirmed",
        "prior_finance_learning",
        "condition",
        "build_version",
        "started_at_utc",
        "duration_seconds",
        "visible_duration_seconds",
        "terminal_status",
        "authored_early_exit",
        "decisions_viewed",
        "emergency_reached",
        "outside_help",
        "explanation_text",
        "explanation_score",
        "tradeoff_text",
        "tradeoff_score",
        "bill_source_text",
        "bill_source_score",
        "refill_text",
        "refill_score",
        "learning_items_answered",
        "learning_items_correct",
        "game_like_rating",
        "play_again",
        "replay_started",
        "feedback_text",
        "defect_ids",
        "reported_condition",
        "assignment_match",
        "self_reported_status",
        "self_reported_time_band",
        "device_type",
        "technical_notes",
        "tracking_consent",
        "logging_status",
        "evidence_source",
        "protocol_deviation",
        "form_submitted_at_utc",
        "timing_source",
        "last_observed_elapsed_ms",
      ];
      const dir = path.join(
        privateDir,
        new Date().toISOString().replaceAll(":", "-"),
      );
      await mkdir(dir, { mode: 0o700 });
      await writeFile(
        path.join(dir, "trial_events.csv"),
        csv(eventRows, eventKeys),
        { mode: 0o600 },
      );
      await writeFile(
        path.join(dir, "trial_sessions.csv"),
        csv(
          sessionRows.filter((s) => s.attempt_type === "first"),
          keys,
        ),
        { mode: 0o600 },
      );
      await writeFile(
        path.join(dir, "trial_replays.csv"),
        csv(
          sessionRows.filter((s) => s.attempt_type === "replay"),
          keys,
        ),
        { mode: 0o600 },
      );
      await writeFile(
        path.join(dir, "invitation_log.csv"),
        csv(
          p.map((row) => ({
            ...row,
            invited_at_utc: row.invited_at_utc.toISOString(),
            started_status: sessions.some(
              (s) => s.participant_id === row.participant_id,
            )
              ? "started"
              : "not_started",
          })),
          [
            "participant_id",
            "condition",
            "build_version",
            "evaluator_type",
            "eligibility_confirmed",
            "prior_finance_learning",
            "invited_at_utc",
            "revoked",
            "started_status",
          ],
        ),
        { mode: 0o600 },
      );
      console.log(
        "Private CSV exports saved. Test participants, nicknames and access tokens excluded. Earliest verified matching first-attempt answers joined; learning items Q5–Q8 scored against the answer key.",
      );
      await writeFile(path.join(dir,"form_reviews.json"),JSON.stringify(reviews,null,2),{mode:0o600});
    } finally {
      client.release();
    }
  } else {
    throw new Error(
      "Commands: allocation | invite-test TEST-code A|B | confirm-survey session-uuid actual-UTC-time | export",
    );
  }
} catch (e) {
  console.error(
    "Trial admin operation failed:",
    (e as { code?: string }).code ?? (e as Error).message,
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
