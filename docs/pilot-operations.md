# Pilot operations — production and participant management

Jimmy Pang agreed by email on October 28, 2026 at 11:07 PM New York time to the December 15 withdrawal cutoff, one-year retention after actual testing ends, and disclosed coded AI-assisted analysis. He offered to publish the capstone copy. Aiman replied at 12:00 AM October 29 asking for a controlled test deployment after configuration. This is sponsor approval, not evidence that a stable deployment exists or that production tests have passed.

## Launch order (own deployment, updated November 7, 2026)

The study runs on Aiman's Replit deployment `@ay2955/GamiFynancial-Study` (https://gami-fynancial-study.replit.app) with one Neon database shared by the app and the private scripts. Replit publishes the two artifacts directly (`artifacts/gamifinancial` static site and `artifacts/api-server`), so `scripts/production.mjs` is not used; its survey-URL check is replaced by the publish-config test in `tests/production.test.ts`.

1. Done (Nov 6): Neon `DATABASE_URL` is a Replit Secret linked to the deployment; `trial:migrate` applied; TEST invitations accepted on the published link.
2. Done (Nov 6-7): the frontend build sets `VITE_TRIAL_SURVEY_URL` to `STUDY_POST_RESPONDER_URL` (study post-play Form) in its artifact config; the test fails if it changes or if either config contains an access switch. TEST sessions use the rehearsal Form.
3. Done (Nov 6-7): published-domain rehearsal with TEST-FORM004-010 (consent gating, reload, dropped connection, republish persistence, first/replay separation, wrong-version and duplicate reviews, replay unlock) and an export containing no TEST rows. See `trial-cashflow-v1.md`.
4. Done (Nov 13): final pre-launch check (49/49 tests against Neon; live A and B QA plays completed on build `cashflow-ab-v3` on Nov 9). Build and Forms frozen from Nov 13 (no further publishes during the pilot unless a defect is found and recorded).
5. Done (Nov 13, after the step-4 check): study initialized once (20 codes, concealed 10 A / 10 B, reference dated 2026-11-13); `TRIAL_ALLOW_STUDY=true` added as a Replit Secret (not in Git or artifact config) and the app republished. Original instruction: deliberately and once, run `trial:manage` `init` with `public_origin` `https://gami-fynancial-study.replit.app` (preview first, then `--apply` with `TRIAL_ADMIN_ENABLE_STUDY=true` set only in that Shell command), and add `TRIAL_ALLOW_STUDY=true` as a **deployment secret** and republish. Real codes stay blocked until both are done; neither switch belongs in Git or in an artifact config.

## Participant workflow

The study stays at 20 codes, P001–P020. Initialization creates a single concealed shuffled sequence of 10 A / 10 B in the database, with no code assigned a version. A code claims the **next unused slot only after verified eligibility and both agreements**. Initialization cannot overwrite a study. Withdrawal does not recycle the slot or silently recruit a replacement.

1. Keep a private contact-to-code list separately from the database and analysis exports. Send each volunteer their code, participant information and pre-form link, without a version or game token. Code dropdowns do not prove identity: check against the issued contact record.
2. Review the actual saved pre-form response as described in `trial-forms.md`. Positive P2/P3/P4 are all required. Review before activation. A declined or missing agreement cannot activate access.
3. Preview and apply an activation request. Open the newly generated private invitation file only after the command reports success. Send that person the code, assigned version, personal link, neutral instructions and post-form fallback link. The version cannot be edited by the player.
4. Review the actual post-form response. Code/version and first-attempt timing must match. The first valid response is used; mismatches and duplicates are retained for review. Merely opening the form does not unlock replay. Survey verification remains manual, as allowed in 3B.
5. Check status and export regularly. First attempts and replays are separate. Test and withdrawn records are excluded. Review free text for identifying details before AI-assisted scoring; private exports are not automatically safe to upload.

## Commands (run in the repository root)

Create request JSON files privately under `artifacts/api-server/.local/trial-private/`. All management commands preview by default; append `--apply` for the reviewed write. Set the operator-only `TRIAL_ADMIN_ENABLE_STUDY=true` environment variable for applied real management and form-review operations.

`pnpm --filter @workspace/api-server trial:manage .local/trial-private/request.json`

`pnpm --filter @workspace/api-server trial:manage .local/trial-private/request.json --apply`

Every request has `study_id: "capstone-2026"`, `actor: "Aiman"`, a non-identifying audit `reference`, and an `action` below. Keep references short (e.g. response row or withdrawal ticket); no contact details. Preview never commits or writes a token file.

| Action | Extra fields | Result |
|---|---|---|
| `init` | `public_origin` (actual stable HTTPS origin only) | 20 unassigned codes and concealed sequence; once only |
| `status` | none | Code, clearance, assigned version if activated, first attempt, survey verification and withdrawal status; no secrets |
| `activate` | `participant_id` | Verified consent checked, next slot assigned, private invitation file generated |
| `rotate` | `participant_id` | Replaces a lost/leaked token without changing code, version or first attempt; old token stops working |
| `revoke` | `participant_id` | Stops further access but retains data for analysis |
| `withdraw` | `participant_id` | Stops access and excludes all this person's gameplay and surveys from future analysis exports, including replays |
| `close` | `actual_end_utc` (actual ISO UTC timestamp) | Closes gameplay access, records actual testing end and one-year deletion anniversary; rejects future dates and dates before recorded activity |

Example request (status is read-only):

```json
{"study_id":"capstone-2026","action":"status","actor":"Aiman","reference":"routine-progress-check"}
```

For `init`, use reference `Jimmy approval 2026-10-28 23:07 America/New_York; launch checks completed YYYY-MM-DD` with the actual check date. Do not copy a placeholder domain into a real initialization.

`pnpm --filter @workspace/api-server trial:review .local/trial-private/response.json [--apply]`

`pnpm --filter @workspace/api-server trial:admin export`

The timestamp-only `confirm-survey` shortcut is disabled. The old file-based `allocation` shortcut is disabled so there cannot be two competing allocation records. Preserve any earlier rehearsal files but do not use them for recruitment.

## Withdrawal, closure and deletion

Requests for exclusion are accepted through **December 15, 2026 at 11:59 PM America/New_York** (December 16 at 04:59 UTC). The tool also allows a later request if Aiman chooses to honor it; it never refuses a withdrawal automatically. Closing testing does not close the withdrawal process. Record the request reference and run `withdraw`; separately remove that code from previously exported/scored copies and update reports. The operation does not erase the audit trail or claim to remove previously shared aggregate summaries.

After the last actual testing activity, run `close`. Communicate the actual end and deletion date to participants. Retain project-controlled contact mapping, coded database records, Forms responses, exports and working copies for one year after actual testing ends, then delete those copies through a reviewed procedure. This tool schedules no destructive deletion. Provider-managed backups follow provider processes; keep a deletion checklist and evidence rather than promising removal of all backups. Do not store contact mappings or invitation files solely on an ephemeral deployment disk; keep them in restricted researcher storage, separate from analysis.

## 3B consistency check

| 3B requirement | Implementation |
|---|---|
| 20 adults 18–20, balanced concealed assignment | Fixed 20-code registry; 10/10 shuffled slots; manual eligibility verified before next-slot activation |
| Remote unsupervised, one story, 10-minute wall-clock limit | Existing trial engine retained; instructions and timer unchanged |
| Code/version authoritative in server; nickname only display | Hashed private invitation token; server assignment; nickname omitted from exports |
| No screen recording | Gameplay events and survey only |
| First attempt immutable, replay after actual submitted response | Existing first-session uniqueness retained; verified form required; timestamp bypass removed |
| Selected code and A/B confirmation | Existing Google Form dropdowns/choices retained; mismatch never overwrites assignment |
| First-attempt main analysis; missingness preserved | Separate replay export; no automatic scoring; `assignment_match` uses match/mismatch/unresolved |
| Withdrawal and agreed retention | Withdrawal flag excludes future exports; actual end plus one calendar year recorded; prior-copy cleanup documented |
| Stable remote access and persistence | Same-server build prepared; published-domain and restart tests still required before recruitment |

Revised schedule (reported in 8B): pilot November 16-20, 2026. Changed on November 13: testing opens November 14 (window November 14-20; pre-play participant notice date line changed to match on November 13 and checked on the live form), so recruitment replies can be activated over the weekend. Deadline unchanged: response deadline November 20 at 11:59 PM New York time (shown in the updated participant notice). Extended on November 17 (no pre-play responses yet): testing window November 14-22, response deadline November 22, 2026 at 11:59 PM New York time; participant notice updated and checked on the live form. Analysis and revision compress to November 23-24; sponsor demonstration still targeted for November 25 and no later than November 30. Extended again on November 22 (16 played; 8 A / 6 B fully complete): response deadline November 23, 2026 at 11:59 PM New York time; pre-play notice and tracker message updated and the notice checked on the live form. The game has no automatic close, so no deployment change was needed. Analysis and revision move to November 24-25; the sponsor demonstration moves to late November, no later than November 30. Extended a third time on November 23 at 11:05 PM (24 played; 12 A / 9 B fully complete, P014 B awaiting its pre-play form): response deadline November 24, 2026 at 11:59 PM New York time; pre-play notice and tracker message updated and the notice checked on the live form. Analysis moves to November 25-26 (November 26 is Thanksgiving); 8C, 9A and 9B are due November 30, so the sponsor demonstration and 9B acceptance must fit November 27-30. Recruitment channels: NYU Indonesia club; LSPR undergraduate business students not in Aiman's classes, invited through a neutral channel, voluntary with no effect on grades, after LSPR permission.

## Verification on October 29, 2026

- API TypeScript check passed locally.
- Additive migration applied to the existing Replit development database; public game tables unchanged.
- 43 automated checks passed, covering existing story/tracking/form behavior and new production routing and participant-management rules.
- Production frontend/API build passed in Replit.
- `node scripts/production-smoke.mjs` passed against the built server and migrated development database. The temporary server used disabled real-study access and was stopped afterward.
- Jimmy-approved participant notice saved in the unpublished study pre-play Google Form. Study questions and code/version choices unchanged.
- Replit still reports no deployment permission for Aiman. These results are development-environment evidence; the stable published deployment, production database persistence and real survey URL still require launch verification.

The management interface is a private researcher command-line tool, not a public administrator page. Its status output supplies the coded tracking register; keep personal contact details in separate restricted storage. No real participant enrollment or activation was performed during preparation.

## Pre-issued links (decided November 17, 2026)

Aiman cannot review each pre-play form before sending a link, so all links are issued in advance:

- The study is extended to 30 codes (P001-P030). The original concealed 10 A / 10 B sequence is kept for P001-P020; P021-P030 get a new shuffled 5 A / 5 B, so the total is 15 A / 15 B.
- `trial:manage` action `preissue` (with `--apply` and `TRIAL_ADMIN_ENABLE_STUDY=true`) activates every code in ordinal order and writes one private file `.local/trial-private/STUDY-LINKS-<timestamp>.txt` (code, version, link). Tokens are never printed.
- Hand out codes strictly in order to volunteers as they reply. If one version is short of 10 completed sessions near the end, give the next unused codes of that version. Record this in 8C.
- Consent: the game's start screen now has three required tick boxes (age and eligibility, read the participant information and agree, agree to recording); Start stays disabled until all are ticked. The pre-play form remains Step 1. After the pilot, reconcile sessions against pre-play responses: anyone who answered No or did not submit is withdrawn from analysis (`withdraw`). A No received before play blocks the link through `trial-review-form`.
- Participant notice wording changed accordingly. This is a protocol change from 3B (review before link) and must be reported in 8C.

## Post-pilot reconciliation rules (decided November 24, 2026, before any answers were reviewed)

- Duplicate post-play forms (P014, P022): use each participant's latest submission, because a participant may have resubmitted to correct the first. Only the latest is entered through `trial:review`; earlier ones are recorded as superseded in the reconciliation log. (The export joins the earliest accepted review, so entering only the latest implements this rule without a code change.) Duplicate pre-play forms (P019): all answers are Yes, so either copy gives the same result; the latest is used for consistency.
- Version mismatch (P022: game record A, form answered B on both submissions): the game record decides the version. Under the 3B rule, `postMatch` returns `version_mismatch` and the form answers are left out of the joined analysis; P022's gameplay stays in. Report in 8C.
- Order: review every pre-play and post-play response first, then run `close` with the actual end time. `trial:review` refuses pre-play responses after closure and post-play responses submitted after the recorded end.

### Reconciliation applied (November 24, 2026, about 10:45 PM New York time)

- Source: Forms CSV exports downloaded November 24 (26 pre-play rows, 27 post-play rows), kept in Aiman's private folder, not in Git.
- Unused codes P027, P029, P030 revoked (`revoke`, records kept). P025 and P026 had been sent out and stayed open until the published deadline.
- P027/P028: both P027 forms (pre 9:54:27 AM, post 10:00:36 AM, version A) bracket P028's only session (9:55:43-9:56:21 AM, version A) on November 24; entered under P028 with the original code noted in `response_reference`. Same invitation, code mistyped in the forms.
- Duplicates superseded under the latest-response rule: pre P019, post P014, post P022.
- `trial:review --apply` results: 24 post-play `accepted`; 1 `version_mismatch` (P022); 25 pre-play `already_started_manual_review_required`. All 25 pre-play answers are Yes to P2-P4, so no one is withdrawn. The last result is expected under pre-issued links (consent ticked in-game first), so participant flags stay as set at pre-issue; P5 (prior learning) is taken from the Forms export for analysis.
- Timing: every post-play form was submitted after its session ended. 16 of 25 pre-play forms were submitted after the participant started playing (report in 8C).
- To check in analysis: very short completed sessions (P001 33 s, P028 38 s).

### Study closed (November 25, 2026, about 8:00 PM New York time)

- No activity after the deadline: P025 and P026 never started a session, and no new form responses arrived after November 24, 10:00:36 AM.
- P025 and P026 revoked (sent out but unused). Revoked in total: P025, P026, P027, P029, P030. 25 codes played.
- `close` applied with `actual_end_utc` 2026-11-24T15:00:36Z (last real activity: the P027/P028 post-play form). Recorded deletion due date: 2027-11-24T15:00:36Z (manual, documented deletion across the database, Forms, contact list and exports).
- Both Google Forms set to "Not accepting responses"; checked on the public responder links.
- Still to do: tell participants the actual end date (November 24, 2026), the withdrawal deadline (December 15, 2026, 11:59 PM New York time) and the deletion date (November 24, 2027).

## Post-pilot revision (November 25, 2026): First Paycheck Quest in the full game

Promised in 8B ("make at least one feedback-driven revision (planned: moving the storyline into the full Money Kingdom game) and retest it"). Made in Aiman's copy only (GitHub aimanyamanie/GamyFinancial and his Replit), not in Jimmy's own app. The pilot route `/trial` and its engine (build `cashflow-ab-v3`) are unchanged, so the pilot stays reproducible.

What changed:
- For ages 18–20, the main game's original First Job arc (three swipe cards) is now played as the four-decision cash-flow quest from version B (`lib/cashflow-quest.mts`, build `cashflow-quest-v1`, screen `CashflowQuestScreen.tsx`). It starts when the main story would show the arc, or from a dashboard button until it has been played once. Other age bands keep the original arc.
- The money logic is the pilot engine called unchanged (a test checks that quest and pilot states are identical step by step).

Each change traced to a pilot finding:

| Finding | Evidence | Change |
|---|---|---|
| F1: the cost of saving is missed; savings vs borrowing unclear | Q6: 9 of 25 chose "keeping money aside has no downside" (A 5/13, B 4/12); one comment asked how each option affects finances in the long run | Every option shows a long-run / trade-off line; feedback adds "The trade-off: …" after payday and "Savings vs borrowing: …" after the repair and in the review |
| F2: scoring unclear | One comment "about the scoring part" | End screen shows a 0–3 score, one point per result, each with a one-line reason |
| F3: not game-like enough | Rated 4–5: A 5/13 (38%), B 7/12 (58%); 3A target 70% | Quest runs inside the kingdom: royal advisor, step progress bar, then kingdom scores, XP (+45) and coins (+15) move with the money outcome on the game's consequence screen. Mapping: savings +8/+4/-4, debt -4/+4/+8, risk +5 if borrowed else -4, mood +6 if the trip was taken else +2, cash +3 if 100+ left |

Retest (November 25): `trial:test` 53 of 55 pass locally (the 2 others need the Neon database and run in Replit), including 20 new quest tests over all 16 paths (money conservation, pilot text kept, trade-off lines present, score consistent, kingdom changes bounded). Game type check and content lint pass. Local browser play-through: costly path scores 1/3, careful path 3/3, kingdom stats change as mapped, the dashboard button disappears after completion, 14–17 players do not see it, `/trial` still shows build `cashflow-ab-v3`. The effect on learning or game-like ratings is not yet measured; a follow-up test with new players awaits Jimmy's decision.

### Revision 2 (November 26, 2026): shorter screens after a play-through

Aiman played the quest end to end and found too many taps and an end summary that kept growing. The pilot engine's feedback is a running recap (each result screen repeats every earlier step), and each option carried three lines of text. Changes, presentation only (money logic, choices, amounts, score and kingdom rules unchanged; build label stays `cashflow-quest-v1`):

- One tap per step: choosing an option goes straight to the next card. What happened is shown in a short box above it, so the separate result screen and its Continue button are gone (4 choices + 1 claim, down from 4 choices + 3 Continue + 1 claim).
- Only what is new after each choice (`questStepLines`): 1 to 3 lines per step instead of the running recap. Every pilot result line is still shown once over the quest; the trade-off line follows payday and the savings-vs-borrowing line follows the repair.
- Each option shows its label, its long-run line and the After numbers; the short pilot detail line is dropped because the long-run line covers it.
- End screen: the last result, the score out of 3 with one short reason per point, and the lesson in one line.
- Test added: every path shows 1 to 3 lines per step, no line repeats, and every pilot line appears once (21 tests pass).

### Revision 3 (November 26, 2026): how-to-play guide and clearer scores

Same play-through feedback: too many mechanics at once, the Mood score's good direction was unclear, and it was confusing to still owe money while holding cash. Progressive unlocking of features was considered and left as a next step (it changes the whole game flow and could not be built and checked properly before December 7). Instead, presentation only (no rules, scores or rewards changed):

- One-minute "How to play" guide (3 pages): start with the Main Story, extras are optional; what each kingdom score means, whether higher or lower is better and what moves it (Mood: fun raises it, money trouble lowers it, a boost paid for with debt is a bad trade; Debt: only goes down when you repay); coins and story money vs kingdom scores out of 100. Shown once on the kingdom screen after any reward pop-up closes (stored in the browser), and any time from a "How to play" button.
- Ledger: a line saying scores are out of 100, an up or down arrow on every score, and a "What do these mean?" button that opens the score page of the guide.
- First Paycheck Quest: while the player owes money, a note says it stays until they choose to repay and that cash does not cancel it; the end screen says the result will now move the kingdom scores.
- Checked by playing as a new 18–20 player (guide after the advisor pack, shown once, Ledger link) and the costly quest path. Content lint passes; 21 quest tests pass.
- Restart link (November 27, 2026): opening the game with `?restart=1` clears that browser's game save and the guide flag, then removes the parameter so a reload does not reset again (telemetry and sound settings are kept). "Reset Kingdom" in the game's settings now also shows the guide again. Checked: a saved kingdom opened with the link returns to the age picker with a clean URL.

### Revision 4 (November 27, 2026): explain scores at the first choice; tidy the kingdom screen

From the same play-through: the practice swipes showed score changes before anything explained them, the practice cards wrote score changes with the coin symbol ("+5 🪙 cash"), and the kingdom screen had more buttons than activities. Presentation only (no rules, scores or rewards changed):

- Tutorial: one short screen before the first practice swipe explains that choices move scores out of 100, that green is better and red worse (for Debt and Risk, lower is better), and that coins are separate rewards. The full guide stays on the kingdom screen, next to what it explains.
- Practice cards: score changes now read "Cash +5", "Savings +1, Mood +1", matching the main game's format.
- Every choice's score changes (tutorial and main game) are coloured by whether they are good for that score, not by sign: "Debt +20" shows red, "Risk −5" green.
- Kingdom screen: removed the "Play" and "Quests" tiles, which duplicated Start Main Story and the Quest Map card. Build, Advisors and Wardrobe are grouped under "Optional · spend your coins", each with one line on what it does. "Three Ways to Grow" now says everything else on the screen is optional. The guide's first page uses the same wording.
- Hiding optional features until later (progressive unlocking) stays a recommended next step.
- Checked by playing as a new 18–20 player. Content lint passes.

### Revision 5 (November 27, 2026): the story becomes Main Story turn 1; renamed

The separate quest button sat inside the Main Story box and looked like a second Main Story choice, and the word "quest" clashed with the Quest Map (one-question challenges). In normal play the First Job arc starts only by chance (a 25% chance per turn of starting one of several arcs), so many players would never reach the improved content.

- For ages 18–20, "Start Main Story" now opens the First Paycheck Story as the next Main Story turn until it has been played; the Main Story then continues as before. The separate button was removed.
- Renamed on screen from "First Paycheck Quest" to "First Paycheck Story" (code names unchanged).
- The story now counts as one Main Story turn (its result shows "Turn 1 Result" and the next card is Turn 2). The generic portfolio verdict ("compounding…") is no longer shown after it; the story's own lesson and score are.
- Money rules, choices, score and kingdom effects unchanged; 21 story tests pass. Checked by playing as a new 18–20 player: turn 1 opens the story, turn 2 is a normal Main Story card.

### Revision 6 (November 27, 2026): Main Story first, fewer taps to start

From a full review of the first-time flow (20 taps and a scroll before the first real Main Story choice, counting the weekly briefing pop-up):

- Kingdom screen: the Main Story card is now at the top, visible without scrolling. Removed the big title and the "Three Ways to Grow" and "Your Kingdom Goal" panels (the guide's first page and the tutorial's mission screen say the same; the goal sentence was added to guide page 1). Help is a "?" button in the header, plus "What do these mean?" in the Ledger. Status chips follow the Main Story; the age-mode switch moved into Settings.
- Fewer taps: the tutorial's advisor pack is no longer re-sealed on the kingdom screen (the card shows once, opened); the first automatic guide shows page 1 only, with "Let's play" or "Learn more"; the welcome screen now carries the score explanation (one screen instead of two); the weekly briefing pop-up waits until after the first Main Story turn.
- Save and invest choices no longer show a coin symbol next to their labels (🏦 and 📈 instead), finishing the coin-versus-score clean-up.
- Result: 14 taps from a fresh start to the kingdom screen, with Start Main Story at the top. No rules, scores or rewards changed. Checked by playing as a new 18–20 player.

### Revision 7 (November 27, 2026): age groups labelled as age groups

The age-mode switch read "Analyst Mode • 18–20" with picker tiles "Explorer 10–13", "Builder 14–17" and "Analyst 18–20", which did not say the numbers were ages or what switching does. It now reads "Age group: 18–20 · Analyst", the tiles read "Ages 10–13 · Explorer" and so on, the button says "Change", and the note says: "Stories and questions are written for each age group. Your kingdom and progress stay the same." The Quest Map badge reads "Ages 18–20 · Analyst". Labels only; the switch stays in Settings (useful for showing other age groups in demos).

### Revision 8 (November 29, 2026): background music

To make the game feel more like a game, a short original background tune now loops while playing: an 8-bar melody over the chords C, A minor, F and G at 104 beats per minute, synthesised in the browser with the Web Audio API (no audio files, nothing to license). It starts on the first tap (browsers block sound before one), fades in, stops when the header speaker mutes the game, when "Background music" is switched off in Settings, or when the tab is hidden, and is mixed quietly under the sound effects. It plays in the game only, not on the closed pilot pages or demo routes. Checked in a browser: no notes before a tap, notes after a tap, none with music switched off.

### Revision 9 (November 29, 2026): louder music and volume sliders

The music is about twice as loud by default (music volume 80%). Settings now has a "Sound & music" panel: music on/off, a music volume slider and a sound-effects volume slider (plays a short chime when released so the level can be heard). Levels are remembered in the browser; the header speaker still mutes everything. Checked in a browser: the panel opens, and moving the music slider to 40% stores 0.4 and changes the playing volume immediately.

### Revision 10 (November 29, 2026): sound settings behind the header speaker

The header speaker button no longer just mutes; it opens one "Sound & music" panel with Mute everything, Background music on/off, Music volume and Sound effects volume. The separate panel at the bottom of the kingdom screen was removed. Checked in a browser: the panel opens from the speaker, and Mute everything is stored and silences music and effects.

### Revision 11 (November 29, 2026): visual polish

Five cosmetic changes; no change to the money logic or scoring.

1. **Story ending.** When the First Paycheck Story ends, coins and confetti burst over the score card, with a coin sound. A 3/3 result gets a bigger burst, a trophy and "Perfect! Story complete". The burst is skipped when reduced motion is on.
2. **Score changes.** The closed Ledger now shows last turn's changes as small chips (green when good for that score, red when bad; for Debt and Risk, down is good). Opened, each changed score counts from its old value to its new one and its row is outlined green or red. The story's result now also feeds these chips and the kingdom scene pulse (before, only regular turns did).
3. **Impulse Monster.** The floating 👾 in the bottom-right corner, which covered buttons and was not explained, was removed. It is now a tile in the status box showing its mood (Sleepy, Stirring, Hungry, Huge); tapping it opens the same explanation. The guide's last page adds one line on what it is.
4. **Header.** Coins and XP share one small pill, so the player's name fits ("Money Wizard" instead of "Money Wiz…") and the level line stays on one line.
5. **Status box.** The Turn Cycle bar, the Mission pill and the Characters met row are now one box: turn cycle, mission (opens the mission window), Impulse Monster, and characters met.

Checked in a browser (new player via the restart link): the score card shows the burst and "Perfect! Story complete" on the careful path; after the story the Ledger shows Savings +8, Debt −4, Risk −4, Cash +3 and the numbers count up when opened; there is no floating monster and the monster tile opens its panel; the name is no longer cut. Story tests: 21 pass.

### Revision 12 (November 29, 2026): advisor voices, music on the first screen, matching icons

- **Advisor voices.** The Royal Advisor now reads lines aloud using the voices built into the player's browser (Web Speech API; no audio files, nothing sent online). Magnus has a deep, slow, older British voice; Maeve a crisp, older British woman's voice (Scottish where the device has one). These are original character voices, not imitations of any actor. Spoken: the welcome in the tutorial, the reaction after each Main Story choice, the verdict on the result screen, the "What happened" note in the First Paycheck Story, and the sample lines on the advisor picker (the first tap reads the line shown, then "Hear another" reads the next). Music drops while the advisor speaks. "Advisor voice" can be switched off in the header speaker menu, and Mute everything silences it. Voices differ by device.
- **Music on the first screen.** Browsers block sound until the first tap, so the age screen now shows "Tap anywhere to start the music" until it plays; the game also tries to start the music straight away where the browser allows it.
- **Icons.** The Mission tile and the Mission window now use the same icons as the Build (🏗️) and Advisors (🎴) rows, instead of a castle and a group of people.
- The advisor picker no longer says both advisors have the "same voice".

Checked in a browser (speech captured by a test stub): the hint shows before the first tap and disappears after it; Maeve's lines are read at her pitch and rate, Magnus's at his; the tutorial greeting is spoken.

### Revision 13 (November 29, 2026): clearer names and an explained Impulse Monster

Agreed with Aiman after a play-through that found the names and the Impulse Monster confusing.

- **Names.** "Advisors" clashed with the Royal Advisor (Magnus or Maeve), and the game even called card packs "Royal Advisor packs". The collectible cards are now **Council Cards**, opened from **Card Packs** ("Card #N of 12"), and "Royal Advisor" means only Magnus or Maeve. "Build" is now **Build & Earn** (also the screen title and the Mission tip). The section header is "Optional extras", because cards are earned, not bought.
- **Impulse Monster.** The panel showed "0 / 100", which read like a bad score although 0 is best. It now shows a meter from Calm to Out of control and a "How it works" note: it grows with impulse spending, borrowing or risky moves, shrinks with saving, and does not change scores or coins. The First Paycheck Story now moves it too (the trip +4, delaying the bill +3, borrowing +4, saving 400 −3, paying now −2, rebuilding −3, repaying −1; capped at ±10 per story, like a Main Story card). One new automated test; 22 pass.
- **Consistency fixes.** "Stats" is now "scores" everywhere (Ledger, turn result, kingdom picture, reset warning). The turn cycle counts to the "review" (the Strategy Review every 5 turns), so "score" no longer has three meanings. The screen after choosing an advisor no longer describes the old quiz game ("answering quests", "correct answers", "5 worlds"): XP comes from choices and stories, coins are spent on buildings and are not scores. The age screen says "We'll tailor the stories and questions to your age". The tutorial and Mission window use the new names and no longer mention the removed floating monster.

### Revision 14 (November 29, 2026): "Mm." read aloud correctly

Speech engines read "Mm." as the letters "M M". Advisor lines that opened with "Mm." now open with "Hm." (both advisors, sample lines, verdicts and card reactions). As a safeguard, the voice also reads any remaining "Mm-hm" as "uh-huh" and "Mm" as "hm"; the text on screen is unchanged by that rule.

### Revision 15 (November 29, 2026): characters with different starting stats; "stats" everywhere; full consistency pass

Agreed with Aiman after he found that the "Pick your guide" screen was really a cosmetic character choice, easy to confuse with the Royal Advisor.

- **Characters matter.** The screen is now "Choose your character". Each character starts the kingdom with two strengths and two weaknesses that cancel out (counting Debt and Risk as lower-is-better, every starting kingdom has the same total; an automated test checks this). XP, coins and rewards stay the same for everyone. Each card shows its strengths and weaknesses as ✓/✗ chips ("✓ Low Risk", "✗ Low Investment").
  - Patient Investor 🌳 (was Money Wizard 🧙, which looked like Magnus): Investment +15, Opportunity +5; Cash −10, Mood −10
  - Risk Ranger 🛡️: Savings +15, Risk −10; Investment −10, Opportunity −15
  - Fund Captain 🧑‍✈️: Investment +10, Risk −10; Cash −10, Business −10
  - Startup Builder 🚀: Business +20, Opportunity +5; Risk +15, Savings −10
  - AI Analyst 🤖: Debt −10, Cash +5; Mood −10, Opportunity −5
  Saved games keep their stats; a saved Money Wizard shows as Patient Investor.
- **"Stats" everywhere.** The Ledger is now "Kingdom Stats", and every "kingdom score" is now a "stat" (guide, welcome, tutorial, story, turn result, kingdom picture, reset warning). "Score" now means only the story's 3/3 and the Strategy Review. Stat names "Risk Score" and "Opportunity Score" became "Risk Level" and "Opportunity Level"; "Invest" became "Investment".
- **Consistency pass (full play-through as a new player, every main screen).**
  - Fund Arena unlocks by the same rule on the kingdom screen and the Quest Map (3 Main Story turns or Level 2); the map no longer said "700 XP to go".
  - "Fund Manager Arena" sandbox button renamed "Fund Arena".
  - "Quest Arena" became "Quest Map".
  - The Quest Map title says "Quest Map", and its subtitle says worlds unlock with XP.
  - "kingdom tales heard" became "Main Story events played".
  - Building perks and the Wardrobe link say "Council Card(s)" instead of "advisor(s)".
  - Back buttons say "Kingdom" everywhere (not "Dashboard" or "Kingdom Dashboard"), and "dashboard" is now "kingdom screen".
  - The guide says Fund Arena opens "after 3 Main Story turns or Level 2".
  - The tutorial says "bonuses" instead of "buffs".
  - Reset says "pick a new character and age group".
- 56 automated tests pass (two server tests need a database and are unchanged).

### Revision 16 (November 29, 2026): "Fund Manager Arena" world renamed "Investor's Tower"

The Quest Map world "Fund Manager Arena" (unlocks at 700 XP, with its own quests and the Scam Shadow boss) was easy to confuse with the separate "Fund Arena" practice-investing area. The world is now **Investor's Tower** 🏛️ everywhere (map, quests, boss, level-up messages). Saved games that recorded the old world name are converted when they load; checked in a browser with an edited save, which loaded on the kingdom screen with the character kept.

## Revision 17 (November 30, 2026)

- **Payday labels.** "Save 400 · spend 200" and "Save 100 · spend 500" did not say what the money buys (the pilot showed it in a detail line that the quest had replaced with the trade-off). They now read "Save 400 · buy headphones (200)" and "Save 100 · headphones + trip (500)". Money and results are unchanged.
- **Repair note.** "Pay with my wallet, then savings" said "no extra cost" even when wallet and savings could not cover the 350, so the rest was borrowed with a fee. The note now names the amount borrowed and the fee in that case.
- **Day 14 note.** When nothing is owed, the second option is "Keep cash available", but its note talked about debt. It now says cash is ready for everyday needs while the safety net stays smaller.
- **Character screen.** Cards are shorter (the tagline shows only on the chosen card) and Continue scrolls into view after a pick.
- **First building.** The tutorial says the player starts with no coins and gets a 50-coin gift that pays exactly for the Market Stall (the grant no longer adds a spare coin). "+1 coin/turn passive yield" now reads "Earns 1 coin every turn" (ages 18–20).
- **Council Cards.** The first-card screen explains what the cards are (money experts you collect, each giving a small bonus while equipped, two at a time). The 18–20 card quotes are in plain English, and each "Boost" is now "Bonus while equipped" with a plain description (for example "Choices that raise Savings raise it a little more").
- **Swipe cards.** Each stat change on a choice shows the stat's current value ("Savings −5 (now 62)"), and the card says the numbers are kingdom stats out of 100, not coins.

## Revision 18 (November 30, 2026, after the sponsor review meeting)

- **Shorter story text.** Jimmy asked for wording that is "fun, intuitive, relatable", with "no filler words" (his example: the long sentence about the 200 from the phone sale). The four First Paycheck Story cards and every recap line are rewritten shorter in the quest layer; the frozen pilot wording in `trial-story.mts` is unchanged. Payday now names the prices up front: trip (300), headphones (200). A test checks that every pilot line has a shorter quest version.

## Revision 19 (December 6, 2026)

- **Kingdom Journal** (sponsor feedback, November 30: ask what the most important thing was, by a choice or the player's own words, with a bigger reward for their own insight). It appears after the First Paycheck Story and after every Strategy Review (every 5 Main Story turns). The Royal Advisor asks the question aloud. Choices are built from the player's own moves (story) or the lessons of their most recent cards (review). Tapping a choice earns 10 coins; writing one sentence in their own words earns 25 coins and an "Insight stamp". Entries are kept in the player's browser only and listed under "Kingdom Journal" on the kingdom screen. Logic: `lib/kingdom-journal.mts`; tests: `tests/kingdom-journal.test.ts`.
- **The misconception choice.** After the First Paycheck Story only, one choice is the pilot misconception "Saving has no real downside" (held by 9 of 25 pilot players). Evidence considered: multiple-choice lures can create false knowledge (Roediger & Marsh, 2005), but immediate feedback removes most of that cost (Butler & Roediger, 2008); naming and then correcting a misconception (refutation) improves learning (Schroeder & Kucera, 2022, g = 0.41); corrections rarely backfire (Swire-Thompson et al., 2020); generating an answer yourself improves memory (Bertsch et al., 2007); debriefing is where game-based learning happens (Crookall, 2010). So the lure appears once, right after the player felt the trade-off, never first or last in the list, and picking it always shows an immediate correction with the player's own numbers; the journal saves the corrected statement. Strategy Review prompts contain only true lessons.
- **Plain-language swipe cards.** All 29 Main Story cards have new 18–20 text, lessons and, where needed, button labels (`data/swipePlain1820.ts`, applied at display time in `adaptSwipeForAgeBand` so the authored cards and the frozen pilot snapshot stay unchanged), removing jargon such as "discretionary spend", "CPI print", "capex", "CAC" and "net-30", and fixing questions that did not match their buttons. Stat outcomes are unchanged. Tests: `tests/swipe-plain-1820.test.ts`.
- **Security fix.** Replit's publishing scan blocked revision 19 because of a critical advisory in `cross-spawn` 7.0.x (GHSA-ghv9-86vm-4v8m, command injection on Windows), reached only through the project-video package. A pnpm override pins `cross-spawn` to ^7.1.0 (installed 7.1.2); `pnpm audit` now reports no critical issues.
