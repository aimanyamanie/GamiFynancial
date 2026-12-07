# Google Forms and gameplay matching

## Current status

The technical rehearsal passed on October 28, 2026. These are synthetic records, not participant findings. Actual study forms remain unpublished. Jimmy approved the participant arrangements on October 28, 2026 at 11:07 PM New York time. Recruitment still requires the verified stable participant URL and production rehearsal. See pilot-operations.md.

The workflow uses the researcher-verification option in 3B. Google Forms does not automatically notify the game. Aiman reviews the actual saved response and applies it through the private Replit script. Participants can play unsupervised after clearance; optional replay becomes available after the post-play response is verified. Opening the form alone never confirms submission.

## Forms

| Purpose | Editor ID |
| --- | --- |
| Study pre-play (draft) | 1qAzVgtURs3Tc3xaWtV3wCVqLM9DQRsYIDMLmoGrEvg8 |
| Study post-play (draft) | 1qXVls2o2Ny58o7hzrKZUENLSuoLw3Zk7vz5N1zB0PIk |
| Rehearsal pre-play | 1HztknJX66aoTSoTkhq4oVJLIlAaOn0Tm2Mul1zeg010 |
| Rehearsal post-play | 1nRutgtEDwhpneymrbeaJETcCHsxwsmIXW7a6o3shb9c |

Open an editor at `https://docs.google.com/forms/d/EDITOR_ID/edit` using the NYU account. Rehearsal forms contain TEST-FORM001–020; study forms contain P001–020. Never mix them. Participant codes and A/B version are selected, not typed. The code dropdown is an identifier, not authentication; the private game invitation authorizes access.

## Researcher steps

1. Inspect the saved individual response or download Responses → More options → Download responses (.csv). Keep the original export privately. Verify the actual code rather than the intended selection. Do not guess or silently correct a mismatch.
2. Convert the actual form timestamp to UTC. Check the export timezone; do not infer it solely from an ambiguous abbreviation. October rehearsal timestamps were cross-checked against the live clock and used UTC−04:00. Review time is not submission time.
3. Save a normalized JSON file under `artifacts/api-server/.local/trial-private/`. Include `stage` (`pre` or `post`), `participant_id`, `submitted_at_utc` (ISO timestamp ending Z), `source_form_id`, `response_reference` (original export/row or individual-response reference), `reviewed_by`, and `answers` containing the exact P1–P5 or Q1–Q14 strings. Preserve optional blank answers as blank. Never put these private files in Git.
4. Preview with `pnpm --filter @workspace/api-server exec tsx scripts/trial-review-form.ts .local/trial-private/RESPONSE.json`. Inspect the result, then repeat with `--apply` to save the review.
5. Pre-play requires affirmative P2 eligibility, P3 participation agreement, and P4 tracking agreement. A No remains blocked. A response after gameplay has begun requires manual review instead of overwriting clearance.
6. Post-play must match the server-assigned version and an ended first attempt; its submission must follow that ending. Rejected reviews remain in the audit log without unlocking replay. Repeating the same review returns `already_reviewed`. Earliest accepted response supplies analysis answers. Resolve suspicious duplicate or mismatched responses with the participant rather than assuming identity from a dropdown.
7. Run `pnpm --filter @workspace/api-server trial:admin export` for the private study export. First attempts and replays are separate files; all TEST records are excluded. Accepted survey answers join to the first session only. Learning items Q5–Q8 are multiple choice and are scored automatically against `LEARNING_KEY` in `lib/trial-forms.mts` (1 = key, 0 = any other answer including "Not sure", blank = not answered, never zero).

Use the reviewed-response script above. The older timestamp-only `confirm-survey` shortcut is now disabled. Real pre-play reviews require an initialized enrollment but no assignment; activation follows positive verification. Real applied reviews require TRIAL_ADMIN_ENABLE_STUDY=true.

## Rehearsal evidence

| Test code | Result |
| --- | --- |
| TEST-FORM001 / A | One completed first attempt, 1 choice, 6 recorded events. Correct form joined to session a91926a0-b34c-4c10-9c43-ea6ee5ad4347. A deliberately reported B was rejected. Replay blocked before verification and enabled afterward; one replay remained linked separately. Duplicate import did not create another accepted response. |
| TEST-FORM002 / B | One completed first attempt, 4 choices, 20 recorded events. Correct form joined to session d785e555-a604-4f6a-8577-f9db49269b51. Lower-reserve path ended at 35 cash, 0 reserves, 0 debt after repaying 165. |
| TEST-FORM003 | Pending verification: invitation API returned 403; no gameplay session. |
| TEST-FORM015 | Saved pre-play response declined tracking: invitation API returned 403; no gameplay session. |

Database audit verified ordered events without sequence gaps, assigned versions, exact first-session joins, submission timestamps, and replay parent linkage. The declined form initially intended for code 003 actually saved under 015 during browser testing; the original response was preserved and processed as 015. This demonstrates why saved responses must be checked.

These checks demonstrate the manual verification workflow in the development preview. They do not establish participant identity, real learning outcomes, production hosting availability, or readiness to recruit before the outstanding study arrangements are settled.
