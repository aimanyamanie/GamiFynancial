import { z } from "zod/v4";
import { TRIAL_EVENTS } from "../../../../lib/trial-protocol.mjs";
const id = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[A-Za-z0-9_.:-]+$/);
const amount = z.number().finite().min(0).max(1_000_000);
const movement = z
  .object({
    id,
    amount,
    due_stage: z.enum([
      "payday",
      "routine",
      "emergency",
      "recovery",
      "after_story",
    ]),
    status: z.enum(["pending", "received", "paid", "cancelled"]),
    cause_id: z.string().uuid(),
  })
  .strict();
const movements = z.array(movement).max(50);
const kingdomStats = z
  .object({
    health: z.number().finite(),
    cash: z.number().finite(),
    savings: z.number().finite(),
    debt: z.number().finite(),
    investment: z.number().finite(),
    business: z.number().finite(),
    risk: z.number().finite(),
    mood: z.number().finite(),
    opportunity: z.number().finite(),
  })
  .partial()
  .strict();
export const stateSchema = z
  .object({
    screen: z.enum(["decision", "feedback", "summary"]).optional(),
    kingdom_stats: kingdomStats.optional(),
    stage: id,
    cash: amount.nullable(),
    reserves: amount.nullable(),
    debt: amount.nullable(),
    choices: z
      .array(
        z
          .object({ turn_id: id, choice_id: id, event_id: z.string().uuid() })
          .strict(),
      )
      .max(20),
    pending_effects: z
      .array(
        z
          .object({
            id,
            cause_id: z.string().uuid(),
            due_stage: id,
            applied: z.boolean(),
          })
          .strict(),
      )
      .max(50),
    receipts: movements,
    payments: movements,
  })
  .strict();
export const eventSchema = z
  .object({
    event_id: z.string().uuid(),
    event_sequence: z.number().int().min(2).max(10000),
    event_time_utc: z.string().datetime(),
    elapsed_ms: z.number().int().min(0).max(86_400_000),
    visible_elapsed_ms: z.number().int().min(0).max(86_400_000),
    event_type: z.enum(TRIAL_EVENTS),
    turn_id: id.optional(),
    choice_id: id.optional(),
    cause_id: z.string().uuid().optional(),
    cash_before: amount.nullable().optional(),
    cash_after: amount.nullable().optional(),
    reserves_before: amount.nullable().optional(),
    reserves_after: amount.nullable().optional(),
    debt_before: amount.nullable().optional(),
    debt_after: amount.nullable().optional(),
    end_reason: z
      .enum([
        "completed",
        "authored_early_exit",
        "explicit_stop",
        "time_limit",
        "technical_failure",
      ])
      .optional(),
    error_code: z
      .enum([
        "network_unavailable",
        "storage_unavailable",
        "scenario_error",
        "tracking_conflict",
      ])
      .optional(),
    visibility: z.enum(["visible", "hidden"]).optional(),
    state_delta_json: z
      .object({
        kingdom_stats: kingdomStats.optional(),
        receipts_before: movements.optional(),
        receipts_after: movements.optional(),
        payments_before: movements.optional(),
        payments_after: movements.optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((e, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (e.visible_elapsed_ms > e.elapsed_ms)
      fail("visible time exceeds elapsed time");
    if (
      ["decision_view", "choice_selected", "emergency_reached"].includes(
        e.event_type,
      ) &&
      !e.turn_id
    )
      fail("turn_id required");
    if (e.event_type === "choice_selected" && !e.choice_id)
      fail("choice_id required");
    if (e.event_type === "consequence_applied" && !e.cause_id)
      fail("cause_id required");
    if ((e.event_type === "session_end") !== Boolean(e.end_reason))
      fail("end reason belongs only to session_end");
    if (e.event_type === "technical_error" && !e.error_code)
      fail("error_code required");
    if (e.event_type === "visibility_change" && !e.visibility)
      fail("visibility required");
    if (e.end_reason === "time_limit" && e.elapsed_ms < 600000)
      fail("time limit cannot precede 10 minutes");
    if (
      e.elapsed_ms >= 600000 &&
      [
        "choice_selected",
        "decision_view",
        "consequence_applied",
        "emergency_reached",
      ].includes(e.event_type)
    )
      fail("scenario time limit reached");
    if (
      e.elapsed_ms > 600000 &&
      ["completed", "authored_early_exit"].includes(e.end_reason ?? "")
    )
      fail("completion after time limit");
  });
export const startSchema = z
  .object({
    nickname: z
      .string()
      .trim()
      .min(2)
      .max(30)
      .refine((s) => !/[\r\n@]/.test(s), "Use a nickname, not email"),
    attempt_type: z.enum(["first", "replay"]),
    request_id: z.string().uuid(),
  })
  .strict();
export const batchSchema = z
  .object({
    session_id: z.string().uuid(),
    events: z.array(eventSchema).min(1).max(50),
    checkpoint: stateSchema.nullable(),
  })
  .strict();
export class TrialError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export const tokenHash = async (token: string) =>
  (await import("node:crypto"))
    .createHash("sha256")
    .update(token)
    .digest("hex");
