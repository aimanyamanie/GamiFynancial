# A/B emergency-fund implementation: cashflow-ab-v1

Specification finalized October 25, 2026. These exact amounts and dates are implementation decisions by Aiman's project, not amounts prescribed or individually approved by Jimmy. Basis: submitted Assignment 3B (October 19), especially the B specification and Appendix C; Jimmy Pang's October 19 email approving scope and stressing cash-in-hand versus future obligations/receipts. The 1,000-coin starting balance and 350-coin shock remain unchanged. These are fictional educational amounts, not real lending terms or financial advice.

## B: four decisions and schedule

| Decision | Scenario date | Available choices and accounting |
|---|---|---|
| Payday allocation | Day 0 | Start with 1,000 cash, zero reserves/debt. Save 400 and spend 200, or save 100 and spend 500. Both leave 400 cash; the larger reserve costs 300 discretionary spending. Either choice also confirms an online sale, creating a pending 200-coin receipt due day 14; it is not cash. |
| Routine expense | Day 7 | Incur a 300-coin transport/phone bill. Pay 300 now (cash becomes 100, obligation cleared), or charge 300 to a fictional no-fee card (cash stays 400, obligation due day 90). The latter remains owed beyond this story. |
| Emergency | Day 10 | Every path reaches the same urgent 350-coin repair. Use cash then reserves, borrowing only a shortfall; or borrow all 350 to preserve the buffer. Borrowed principal arrives and funds the repair immediately. A one-time 10% fee is added on day 14; principal and fee are due day 90. No other fees or compounding. |
| Recovery | Day 14 | Before the fourth choice, receive the 200-coin sale payment and add any borrowing fee. Move 100 from cash into reserves, or use available cash to repay obligations (emergency principal, fee, then routine bill). If nothing is owed, the second option keeps cash available. Remaining balances and day-90 commitments are shown in the summary. |

Day 90 means after the story; the simulation does not pretend those bills have already been paid. There is no fifth decision. Due stages are payday/routine/emergency/recovery/after_story. All amounts are whole coins; every possible principal is divisible by ten.

The routine bill is recorded as pending before settlement even on the pay-now path. Borrowing fees are scheduled at the borrowing decision and become payable obligations on day 14. A fee does not remove cash when added. Each actual receipt/payment emits a separate consequence event referencing the originating accepted choice. A partial repayment reduces the outstanding payment and adds a separate paid portion, preserving the total and its causal identifier. Total owed is exactly the sum of pending payments, including the routine card bill; it must never be added to those payments a second time.

## Expected differences before recovery

| Payday reserve | Routine bill | Emergency response | New emergency principal | Fee on day 14 |
|---|---|---|---:|---:|
| 400 | Pay now | Cash then reserves | 0 | 0 |
| 100 | Pay now | Cash then reserves | 150 | 15 |
| Either | Defer | Cash then reserves | 0 | 0 |
| Either | Either | Borrow full repair | 350 | 35 |

Deferring the routine bill can prevent immediate borrowing, but leaves the 300-coin day-90 obligation. A larger reserve preserves liquidity at the cost of less earlier consumption. The summary uses the player's actual choices to explain these relationships; it does not invent a universal winning score. The 200-coin receipt is unavailable for the day-10 repair, even though it is expected.

## A: frozen control

`lib/trial-control.mts` is a snapshot of the entire first-job arc at baseline commit `5ca40c7dd666028de0cbb0d138f5bd11f5de80df`. Use the 18–20 overrides, fixed Magnus advisor voice, original choice labels, previews, reactions, lessons and abstract stat deltas. The fixed original starting kingdom scores are health 70, cash 50, savings 40, debt 25, investment 30, business 30, risk 30, mood 60, opportunity 50. Standard 0–100 score limits apply. These scores are never represented as fictional cash balances.

Left at decision 1 or 2 is a valid authored completion. Both sides at decision 3 complete the arc. No forced saving path; only reached decisions are logged. A's currency values remain null and its receipt/payment schedules empty. Original $40/$80/$90 story statements are untouched. The original reward metadata is retained in the snapshot, but the isolated trial does not award persistent XP/coins, buildings, quests or random modifiers. This isolation is applied to both versions as required by 3B. The common launch uses neutral buttons and explicit Continue between decisions rather than the normal full-game navigation. This interface adaptation is documented; it does not change A's narrative content or outcomes.

## Tracking and delivery

- Isolated route: `/trial`, relative to the frontend base path. It branches before GameProvider and cannot write the normal save.
- Invite URL: append `#invite=<private token>` to that route. The fragment is removed immediately and stored in this tab's session storage. Never put invitation tokens in query parameters, source control, analytics or reports.
- The participant's code, A/B assignment and build come from the server. A nickname is display identification only; it cannot choose a condition. Production participants are blocked unless the study flag is explicitly enabled. Current invitations are researcher TEST records only, excluded from study exports.
- The same engine calculates client previews and validates the exact batch/checkpoint on the server. Accepted choices and financial consequences commit atomically. Retry uses the same event IDs. Checkpoints retain choices, screen, stage, balances, schedules and settlement flags. A browser lock prevents the same invitation from playing in two tabs of one browser; server sequence checks reject competing device updates.
- Ten minutes includes background/reload time. Stop and timeout have separate terminal reasons. A valid short ending remains completed. First attempts and post-survey replays have separate linked sessions. Replay requires the researcher to verify the actual response-form submission; opening the form is not proof of submission.
- `VITE_TRIAL_SURVEY_URL` must be configured with the real Google Forms or SurveyMonkey response link before recruitment. It is intentionally unset while the form is unbuilt. The UI shows the code and version alongside the link. Survey matching/response import remains a separate research operation.
- The new build identifier is `cashflow-ab-v1`. Existing foundation test invitations belong to older builds and must not be reused for story testing. Preserve old test records; create new TEST invitations with the admin script.

## Acceptance evidence

Run `pnpm --filter @workspace/api-server trial:test` in Replit. The suite covers every B path, all four authored A terminal paths, cash conservation after every movement, non-spendable expected receipts, day-90 obligations, fees, original-control snapshot comparison, atomic persistence, rejection of altered checkpoints, retry/reload, distinct participant records and replay gating. Follow with both application typechecks and builds, plus a browser walkthrough. Human rehearsal, response-form matching, stable external access, consent/recruitment details and the complete 3B functional gate are still required before inviting the 20 volunteers.

## cashflow-ab-v2 (November 6, 2026): pre-pilot revision after rehearsal feedback

Changed after the published-site rehearsal on November 6, before any participant was invited:

- Version B wording only: plain-language story for 18–20-year-olds (café paycheck, headphones and weekend trip, bus pass and phone plan, cracked laptop screen, phone sale arriving day 14). "Fictional" removed from in-game text. All amounts, options, option IDs, timing and the 10% fee are unchanged; the engine and its server-side reconstruction are unchanged.
- Version B display: Wallet / Savings / You owe / Money on the way labels, green/red change indicators after each choice, and an end-of-story "How you did" benchmark (borrowing, remaining debt, savings).
- Both versions (neutral): larger code and version labels, and the session's elapsed play time on the end screen to support the Q4 self-report.
- Version A story content, kingdom scores and early endings are unchanged (3B control requirement).
- Build identifier changed to `cashflow-ab-v2` so revised-build records are distinguishable from rehearsal records on `cashflow-ab-v1`.

### Same-night fixes after round-2 rehearsal (November 6, 2026; still cashflow-ab-v2, before any participant)

- Replay: the end screen shows "Play again (optional)" only after the researcher has verified the first response form (`replay_available` in the session view); before that it explains when replay becomes available. The misleading "Retry save / resume" button no longer appears after a refused replay. Change indicators reset at the start of a replay.
- Version B day 14: wording now depends on what happened (borrowed or not; amount owed). Amounts and rules unchanged.
- Version A (presentation only): option previews are labelled "Score change: …" and the kingdom-score note says the scores are out of 100, not coins. Story text, lessons, branching and early endings unchanged.

## Post-play Form: two added learning questions (November 6, 2026)

After round-2 rehearsal feedback that two learning questions were too few, both post-play Forms (study and rehearsal, kept identical) gained two multiple-choice items in the "quick money scenario" section. Like Q5–Q6 they use new examples that are not from either version, and each tests an idea that both versions teach: version A cards 2 and 3 ("Savings is for the unexpected — recurring bills come from income"; "Use the buffer; refill it") and version B days 7 and 14.

- Q7 (paying a regular bill): key "From her monthly earnings, because the bill comes every month".
- Q8 (refilling savings after an emergency): key "Put some or all of it back into savings".

Later questions were renumbered: game-like rating Q9, play again Q10, most confusing Q11, outside help Q12, technical issue Q13, device Q14. The review script now accepts Q1–Q14, and the export scores Q5–Q8 automatically (`*_score`, `learning_items_answered`, `learning_items_correct`). Version A content is unchanged apart from the earlier "Score change:" labels. Rehearsal reviews TEST-FORM001–009 used the old numbering; TEST records are excluded from the export.

## Light Money Kingdom style for both versions (November 7, 2026)

After the round-2 rehearsal the sponsor's full game was reviewed (Money Kingdom: castle, Royal Advisor Magnus, swipe cards, kingdom stats with up/down changes). To make the trial look and feel closer to that game without changing what is being compared, both versions now share the same presentation layer:

- purple Money Kingdom styling, castle header and "Money Kingdom" title;
- Magnus, the Royal Advisor, shown as narrator on the start screen, on every decision card and on every result (version A's result lines are Magnus's own reactions in the original game; version B's notes are shown the same way);
- a card icon on every decision (version A uses the icons from the original cards; version B has one icon per day);
- version A's kingdom scores shown as tiles with the original game's stat icons and ▲/▼ changes after each choice, matching the ▲/▼ changes already shown for version B's balances.

No story wording, choices, amounts, scoring or tracking changed, so the build stays `cashflow-ab-v2`. Only TEST data exists under this build. Embedding both stories in the full kingdom game was considered and deferred to after the pilot (the revision and demonstration phase), because it would add onboarding time inside the 10-minute play and is a larger change to the approved 3B design.

### Same-night clarity fixes after TEST-FORM010 (November 7, 2026)

- Start screen: removed "This separate trial does not change your normal game progress…" (participants do not know the full game, which is unpublished) and explained that there are two versions, A and B, and that each personal link is assigned to one of them.
- Version B balance explanation and version A score explanation are now short bullet lists, with "▲ ▼ show the change from your last choice" in both.
- Changes (▲/▼) are now measured against the numbers on the last decision screen, so they stay visible after switching tabs (previously a tab switch refreshed the saved state and cleared them). "Money on the way" no longer shows a change marker; money that arrives in the wallet is listed separately on the Wallet tile (e.g. "▼ -350" plus "▲ +200 phone sale arrived").
- Version B payday result now explains the wallet change: "your wallet went from 1,000 to 400 because you moved 400 into savings and spent 200 on headphones" (and the equivalent for the other choice). Amounts and logic are unchanged.

## Changes after the sponsor's test play (November 9, 2026)

Jimmy played both versions (TEST-FORM011 A, TEST-FORM012 B). A ended after one decision because he chose "Cash & spend", which ends the original first-job arc; B ended after its four decisions. Both felt to him like an automatic stop, and he found B wordy, with mental arithmetic. Pre-freeze presentation changes, same story logic, amounts and scoring (build label stays `cashflow-ab-v2`; only TEST data exists):

- End screen (both versions): a banner says "You reached the end of the story", or for A's authored early endings "The story ended early" with the reason (the next events only happen after a savings split on payday / paying the bus pass from income).
- Version B options show the result of each choice ("After: Wallet · Savings · You owe"; money that arrives later in the story is not counted), and the card and option texts are about a third shorter. This parallels the "Score change" previews version A already shows.
- Version A cards show their original speaker from the game data (The Boss, Wise Grandma) instead of Magnus; Magnus remains on the reactions. Version B has no speaker in its data, so Magnus stays its narrator.
- `cashflow-ab-v3` (same day, Aiman's decision): version A no longer applies the original arc's early endings. Every player sees all three authored cards; wording, choices, score changes and starting scores are unchanged. The end screen shows a review of every decision (Magnus's reaction and the lesson) in A, and the "How you did" list in B. Reason: the early endings gave some A players a single decision (about one minute) against four in B, so exposure was not comparable, and in the full game play continues after an arc ends. To be reported to Jimmy and in 8C as a pre-pilot change to the 3B design ("kept A's original content and early endings").
