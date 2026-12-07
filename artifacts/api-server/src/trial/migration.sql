-- Dedicated schema: no alterations to existing public tables or game saves.
CREATE SCHEMA IF NOT EXISTS trial_tracking;
CREATE TABLE IF NOT EXISTS trial_tracking.participants (
 participant_id text PRIMARY KEY CHECK (participant_id ~ '^(P00[1-9]|P0[12][0-9]|P030|TEST-[A-Za-z0-9_-]+)$'),
 token_hash text NOT NULL UNIQUE,
 condition text NOT NULL CHECK (condition IN ('A','B')),
 build_version text NOT NULL,
 is_test boolean NOT NULL DEFAULT false,
 evaluator_type text NOT NULL CHECK (evaluator_type IN ('target_learner','expert')),
 eligibility_confirmed boolean NOT NULL DEFAULT false,
 participation_agreed boolean NOT NULL DEFAULT false,
 tracking_agreed boolean NOT NULL DEFAULT false,
 prior_finance_learning text NOT NULL DEFAULT 'unknown' CHECK (prior_finance_learning IN ('none','informal','course','unknown')),
 player_nickname text CHECK (length(player_nickname) BETWEEN 2 AND 30),
 invited_at_utc timestamptz NOT NULL DEFAULT now(),
 revoked boolean NOT NULL DEFAULT false,
 CHECK (is_test = (participant_id LIKE 'TEST-%'))
);
CREATE TABLE IF NOT EXISTS trial_tracking.sessions (
 session_id uuid PRIMARY KEY,
 participant_id text NOT NULL REFERENCES trial_tracking.participants,
 parent_session_id uuid REFERENCES trial_tracking.sessions,
 attempt_type text NOT NULL CHECK (attempt_type IN ('first','replay')),
 request_id uuid NOT NULL,
 build_version text NOT NULL,
 started_at_utc timestamptz NOT NULL DEFAULT now(),
 ended_at_utc timestamptz,
 terminal_status text NOT NULL DEFAULT 'unknown' CHECK (terminal_status IN ('completed','abandoned','timed_out','technical_failure','unknown')),
 end_reason text,
 last_sequence integer NOT NULL DEFAULT 1,
 elapsed_ms integer NOT NULL DEFAULT 0,
 visible_elapsed_ms integer NOT NULL DEFAULT 0,
 checkpoint jsonb,
 survey_confirmed_at_utc timestamptz,
 UNIQUE(participant_id,request_id),
 CHECK ((attempt_type='first' AND parent_session_id IS NULL) OR (attempt_type='replay' AND parent_session_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_first_attempt ON trial_tracking.sessions(participant_id) WHERE attempt_type='first';
ALTER TABLE trial_tracking.sessions ADD COLUMN IF NOT EXISTS terminal_elapsed_ms integer;
ALTER TABLE trial_tracking.sessions ADD COLUMN IF NOT EXISTS terminal_visible_elapsed_ms integer;
CREATE TABLE IF NOT EXISTS trial_tracking.events (
 event_id uuid PRIMARY KEY,
 session_id uuid NOT NULL REFERENCES trial_tracking.sessions,
 event_sequence integer NOT NULL CHECK(event_sequence>0),
 received_at_utc timestamptz NOT NULL DEFAULT now(),
 payload jsonb NOT NULL,
 UNIQUE(session_id,event_sequence)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_accepted_choice_per_turn ON trial_tracking.events(session_id,(payload->>'turn_id')) WHERE payload->>'event_type'='choice_selected';
CREATE TABLE IF NOT EXISTS trial_tracking.form_reviews (
  fingerprint text PRIMARY KEY,
  participant_id text NOT NULL,
  stage text NOT NULL CHECK(stage IN ('pre','post')),
  submitted_at_utc timestamptz NOT NULL,
  review_result text NOT NULL,
  session_id uuid,
  record jsonb NOT NULL,
  reviewed_at_utc timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS trial_tracking.studies (
 study_id text PRIMARY KEY,
 is_test boolean NOT NULL,
 public_origin text NOT NULL,
 approval_reference text NOT NULL,
 withdrawal_cutoff timestamptz NOT NULL,
 created_at_utc timestamptz NOT NULL DEFAULT now(),
 closed_at_utc timestamptz,
 deletion_due_at_utc timestamptz
);
CREATE TABLE IF NOT EXISTS trial_tracking.enrollments (
 participant_id text PRIMARY KEY,
 study_id text NOT NULL REFERENCES trial_tracking.studies,
 revoked boolean NOT NULL DEFAULT false,
 data_excluded boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS trial_tracking.allocation_slots (
 study_id text NOT NULL REFERENCES trial_tracking.studies,
 ordinal integer NOT NULL CHECK(ordinal BETWEEN 1 AND 30),
 condition text NOT NULL CHECK(condition IN ('A','B')),
 participant_id text UNIQUE REFERENCES trial_tracking.enrollments,
 assigned_at_utc timestamptz,
 PRIMARY KEY(study_id,ordinal)
);
ALTER TABLE trial_tracking.participants ADD COLUMN IF NOT EXISTS data_excluded boolean NOT NULL DEFAULT false;
ALTER TABLE trial_tracking.participants ADD COLUMN IF NOT EXISTS study_id text REFERENCES trial_tracking.studies;
CREATE TABLE IF NOT EXISTS trial_tracking.management_audit (
 audit_id bigserial PRIMARY KEY,
 study_id text NOT NULL REFERENCES trial_tracking.studies,
 participant_id text,
 action text NOT NULL,
 actor text NOT NULL,
 reference text NOT NULL,
 recorded_at_utc timestamptz NOT NULL DEFAULT now()
);
-- Nov 17, 2026: study extended to 30 pre-issued codes (P001-P030). Idempotent constraint updates for existing databases.
ALTER TABLE trial_tracking.participants DROP CONSTRAINT IF EXISTS participants_participant_id_check;
ALTER TABLE trial_tracking.participants ADD CONSTRAINT participants_participant_id_check CHECK (participant_id ~ '^(P00[1-9]|P0[12][0-9]|P030|TEST-[A-Za-z0-9_-]+)$');
ALTER TABLE trial_tracking.allocation_slots DROP CONSTRAINT IF EXISTS allocation_slots_ordinal_check;
ALTER TABLE trial_tracking.allocation_slots ADD CONSTRAINT allocation_slots_ordinal_check CHECK (ordinal BETWEEN 1 AND 30);
