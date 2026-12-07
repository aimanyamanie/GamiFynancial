# Assignment 3B tracking foundation

Source of requirements: submitted `Aiman_Yamanie_Assignment_3B_Final.docx`, October 19, 2026, especially Appendices A–D. Sponsor cash-flow feedback is included. The infrastructure now connects to the isolated A/B storylines described in [the finalized cash-flow specification](trial-cashflow-v1.md). It is **not yet a recruitment-ready experiment**.

## Implemented mapping

| 3B requirement | Implementation |
|---|---|
| P001–P020, assigned A/B, nickname only for private recognition | Dedicated participant table. No public participant list. Nickname 2–30 characters; identity/version attached server-side. TEST-* fixtures are segregated. |
| Unguessable issued link; eligibility and both agreements before collection | 32 random bytes per token, SHA-256 hash in DB; bearer authentication. Refuse participants lacking clearance. Real study access defaults off (`TRIAL_ALLOW_STUDY` absent). |
| Fixed code/build, first attempt through reload | One first attempt per participant enforced by unique index and transaction lock; immutable per-session build. |
| Separate optional replay after survey | Replay has new UUID, explicit idempotent request and original parent ID. Researcher must confirm the actual survey submission first. A form click alone never authorizes replay. |
| Events, retry IDs, sequence, client/server timestamps | Strict event schema, unique UUID/sequence, acknowledgement, atomic transaction, duplicate-payload checks. Missing terminal evidence remains unknown. |
| Cash/reserves/debt and Jimmy's scheduled payments/receipts | Shared deterministic story engine, validated again by the server, calculates amounts, schedules, due stages, settlement status and cause IDs. A currency stays null/absent; kingdom scores remain separate. |
| Save/resume, central readiness, pending-event recovery | Opt-in browser adapter validates central access before start; persists pending events before send, retries same IDs and restores checkpoint. Save errors block further progression. |
| Authored A early exits versus stopping/timeout | Different end reasons map to completed / abandoned / timed_out / technical_failure; end absent = unknown. Post-limit financial decisions rejected. |
| Private first-attempt/events exports, separate replay | Shell-only CSV export; nicknames, tokens and TEST records excluded. Survey/scoring columns blank until validated join. Invitation log retains never-started records. |
| Existing game protection | No changes to normal GameContext, story content or local telemetry. Separate DB schema and separate client storage keys. |

## Replit commands

From the project root:

```sh
pnpm --filter @workspace/api-server trial:migrate
pnpm --filter @workspace/api-server trial:test
pnpm --filter @workspace/api-server build
```

The migration is explicit, additive and repeatable. It creates only `trial_tracking.participants`, `trial_tracking.sessions` and `trial_tracking.events`; no public game tables are changed. Drizzle is restricted to public tables. Tests require the existing DATABASE_URL, listen only on localhost, and clean up their exact TEST-* fixture IDs. No secret value should be pasted into chat or committed.

Researcher-only operations (shell access):

```sh
pnpm --filter @workspace/api-server trial:admin allocation
pnpm --filter @workspace/api-server trial:admin invite-test TEST-rehearsal-a A
pnpm --filter @workspace/api-server trial:admin export
# Only after verifying the real survey response and matching code/condition:
pnpm --filter @workspace/api-server trial:admin confirm-survey SESSION_UUID ACTUAL_SUBMISSION_UTC
```

Files are written under the API project's ignored `.local/trial-private/`. Allocation generates a concealed shuffled 10A/10B list but does not activate study participants. TEST invitations are private files, never printed as public links. No real participants are provisioned by this implementation. Keep exported data separate from GitHub; the repository is not a study database.

## API and adapter contract

- `GET /api/trial/invitation`: return only the authenticated participant's code, condition, build, test flag.
- `POST /api/trial/start`: nickname, attempt_type, stable request_id; existing first attempt is resumed.
- `GET /api/trial/sessions/:id`: own attempt only.
- `POST /api/trial/events`: session_id, ordered event batch and typed checkpoint; returns acknowledged IDs and session.
- Every request uses `Authorization: Bearer <invitation token>`. Never put tokens in query strings, event payloads or analytics logs. Final invitation links should use a URL fragment, then clear it and retain the credential in session storage. No token may be bundled into frontend code.
- `TrialTracking` does not run during normal gameplay. The isolated `/trial` launcher holds a single-tab Web Lock, handles visibility changes, periodically enforces the 600-second limit, and shows save/retry/contact status. It awaits `record()` before advancing the checkpoint. Retry flushes unchanged pending events. Conflicting updates must not silently discard pending evidence.
- Clock values are client evidence, not proof of attention. Network/browser clocks and gaps must be inspected in analysis. No unload event fabricates abandonment.
- A server transaction saves event evidence and checkpoint together. For `cashflow-ab-v1`, the server reconstructs the exact expected transition, checks event consequences and checkpoint equality, and rejects fabricated balances, infeasible choices or extra settlements. Earlier foundation test builds remain transport-test fixtures only and cannot be used in the current launcher.
- Allocate the accepted choice UUID before creating its checkpoint/pending effects and pass it as `event_id` to `record()`. Consequences in the same batch can refer to that UUID via `cause_id`; retries retain it.

## Required before participant use

1. A is frozen from baseline `5ca40c7dd666028de0cbb0d138f5bd11f5de80df`, including early endings; B's amounts and schedule are finalized. Preserve this versioned specification during rehearsal and document any subsequent changes before freezing the study build.
2. The isolated launcher, transitions, summary, stop/timeout and survey-link handoff are implemented. Connect the actual response form and verify its end-to-end behavior before recruitment. Normal gameplay stays separate.
3. Implement researcher activation from the concealed allocation only after approved eligibility/participation/tracking consent. Enforce frozen build compatibility in the launcher. Provide token rotation/revocation and agreed retention/deletion procedure.
4. Create Google Form/SurveyMonkey instruments with required code dropdown and version choice; preserve optional assessment responses. Implement validated survey joining, mismatch review, scoring and missing-data rules.
5. Verify route forwarding on both preview and published URLs. Development API availability does not imply production readiness. Study mode stays disabled until a controlled published deployment is verified.
6. Complete real browser rehearsals in two independent profiles (including offline/reload/multiple tabs), export/join rehearsal, full financial logic tests and accessibility checks. Automated independent clients are useful but do not replace this browser gate.

No participant outcomes or study readiness are claimed by this foundation.
