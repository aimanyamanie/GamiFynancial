// Assignment 3B, Appendix C. Shared protocol; no credentials or personal data.
export const TRIAL_EVENTS = [
  "decision_view",
  "choice_selected",
  "consequence_applied",
  "emergency_reached",
  "session_end",
  "resume",
  "visibility_change",
  "technical_error",
  "form_opened",
] as const;
export type Movement = {
  id: string;
  amount: number;
  due_stage: "payday" | "routine" | "emergency" | "recovery" | "after_story";
  status: "pending" | "received" | "paid" | "cancelled";
  cause_id: string;
};
export type TrialState = {
  screen?: "decision" | "feedback" | "summary";
  kingdom_stats?: Record<string, number>;
  stage: string;
  cash: number | null;
  reserves: number | null;
  debt: number | null;
  choices: { turn_id: string; choice_id: string; event_id: string }[];
  pending_effects: {
    id: string;
    cause_id: string;
    due_stage: string;
    applied: boolean;
  }[];
  receipts: Movement[];
  payments: Movement[];
};
export type TrialEvent = {
  event_id: string;
  event_sequence: number;
  event_time_utc: string;
  elapsed_ms: number;
  visible_elapsed_ms: number;
  event_type: (typeof TRIAL_EVENTS)[number];
  turn_id?: string;
  choice_id?: string;
  cause_id?: string;
  cash_before?: number | null;
  cash_after?: number | null;
  reserves_before?: number | null;
  reserves_after?: number | null;
  debt_before?: number | null;
  debt_after?: number | null;
  end_reason?:
    | "completed"
    | "authored_early_exit"
    | "explicit_stop"
    | "time_limit"
    | "technical_failure";
  error_code?:
    | "network_unavailable"
    | "storage_unavailable"
    | "scenario_error"
    | "tracking_conflict";
  visibility?: "visible" | "hidden";
  state_delta_json?: {
    kingdom_stats?: Record<string, number>;
    receipts_before?: Movement[];
    receipts_after?: Movement[];
    payments_before?: Movement[];
    payments_after?: Movement[];
  };
};
export type TrialSession = {
  participant_id: string;
  condition: "A" | "B";
  build_version: string;
  session_id: string;
  parent_session_id: string | null;
  attempt_type: "first" | "replay";
  started_at_utc: string;
  last_sequence: number;
  elapsed_ms: number;
  visible_elapsed_ms: number;
  terminal_status:
    | "completed"
    | "abandoned"
    | "timed_out"
    | "technical_failure"
    | "unknown";
  ended: boolean;
  checkpoint: TrialState | null;
  is_test: boolean;
  replay_available?: boolean;
};
