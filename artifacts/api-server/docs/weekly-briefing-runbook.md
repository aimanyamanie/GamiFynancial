# Weekly Royal Briefing — Real-World Overlay Runbook (Task #43)

This runbook covers the operational workflow for the real-world flavor
overlay that sits on top of Task #42's deterministic synthetic Weekly Royal
Briefing.

## TL;DR

- A Monday job (`pnpm --filter @workspace/api-server run weekly-briefing:fetch`)
  resolves the current ISO week's synthetic theme, pulls a whitelisted
  RSS item, AI-rewrites it into a 3-age-band medieval-framing headline,
  and writes a row to `weekly_briefings` with `status = pending`.
- A reviewer pulls `GET /api/weekly-briefing/admin/pending` (bearer token),
  reads the suggested headlines + the original RSS item, then calls
  `POST /api/weekly-briefing/admin/{isoWeek}/approve` or `.../reject`.
- Once approved, the game client picks it up at `GET /api/weekly-briefing/current?isoWeek=...`
  and overrides ONLY the headline copy. Theme, condition, amplifier,
  and perk-boost remain owned by the client's synthetic theme.

## Kill switches

There are **three** independent kill switches. Any one of them disables
the real-world overlay end-to-end:

1. **Client flag** (deploy-time): set `WEEKLY_BRIEFING_REAL_WORLD_ENABLED = false`
   in `artifacts/gamifinancial/src/config/designRules.ts`. Default is
   `false` — the overlay is OFF in code and must be turned on explicitly.
2. **Admin token** (env var): unset `WEEKLY_BRIEFING_ADMIN_TOKEN`. All
   admin endpoints return 401, so reviewers can't approve new rows. The
   public `/current` endpoint still works for already-approved rows.
3. **Don't approve**: simply leave new pending rows unreviewed. The
   public endpoint only returns `status = approved` rows; pending rows
   never reach the game client.

A pure "off" stance therefore needs nothing more than leaving
`WEEKLY_BRIEFING_REAL_WORLD_ENABLED = false`. The flag is the lever.

## Required secrets

| Env var | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | api-server + script | Postgres connection (already provisioned) |
| `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` | api-server (script only) | Replit AI proxy URL (auto-provisioned by `setupReplitAIIntegrations`) |
| `AI_INTEGRATIONS_ANTHROPIC_API_KEY` | api-server (script only) | Replit AI proxy dummy key (auto-provisioned) |
| `WEEKLY_BRIEFING_ADMIN_TOKEN` | api-server (HTTP runtime) | Static bearer token for admin endpoints. Set to a long random string. |

## Weekly playbook

### Monday morning (automated)

```bash
pnpm --filter @workspace/api-server run weekly-briefing:fetch
```

Re-runs on the same ISO week are idempotent — if a row already exists,
the script logs `row already exists; skipping` and exits 0. Schedule
via your external cron (Replit Scheduled Deployment, GitHub Actions
workflow_dispatch on a cron, etc).

Flags:

- `--iso-week=YYYY-Www` — force a specific week (manual backfill).
- `--theme-id=ID` — force a specific theme (QA / preview).
- `--dry-run` — skip the DB write; just log the JSON.

### Monday afternoon (human review)

1. List pending rows:
   ```bash
   curl -H "Authorization: Bearer $WEEKLY_BRIEFING_ADMIN_TOKEN" \
        https://your-server/api/weekly-briefing/admin/pending
   ```
2. For each row, read the three age-band headlines, the original
   `sourceTitle` + `sourceUrl`, and any `lintWarnings`.
3. Approve:
   ```bash
   curl -X POST -H "Authorization: Bearer $WEEKLY_BRIEFING_ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"note":"approved"}' \
        https://your-server/api/weekly-briefing/admin/2026-W22/approve
   ```
4. Or reject:
   ```bash
   curl -X POST -H "Authorization: Bearer $WEEKLY_BRIEFING_ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"note":"misframed the story"}' \
        https://your-server/api/weekly-briefing/admin/2026-W22/reject
   ```

After approval the game client picks it up on the next dashboard mount
that falls inside the same ISO week.

## RSS source whitelist

Hardcoded in `artifacts/api-server/src/lib/weeklyBriefingSources.ts`,
keyed on the seven `EconomicConditionId` values the client can resolve
(`boom`, `recession`, `rate-hike`, `inflation`, `tech-surge`,
`trade-shock`, `quiet-quarter`):

- `bls.gov` — Employment Situation, CPI, PPI
- `federalreserve.gov` — Monetary Policy press releases
- `sec.gov` — Press Releases
- `eia.gov` — Today in Energy (fuel/supply themes)

All four are public-sector, nonpartisan, US-anchored, unpaywalled
feeds without editorials. AP / Reuters were intentionally excluded
even though the original brief listed them — the post-AI lint bans
publisher names by string, so any commercial wire would self-veto on
byline leakage. To extend, edit `SOURCES_BY_CONDITION` and add the new
hostname to your reviewer checklist — the post-AI lint already enforces
the whitelist via `isAllowedDomain`.

## Reviewer attribution

Send `X-Reviewer-Id: <handle>` alongside the bearer token on every
approve/reject call. The handle is trimmed + length-capped (80 chars)
and persisted on the row as `approved_by` for audit. Sending nothing is
allowed (column stays `NULL`), but operators should standardize on it.

## Post-AI lint

`artifacts/api-server/src/lib/weeklyBriefingLint.ts` mirrors the client
content linter's banned tier words and adds two extra filters:

- **Publisher names** (Reuters, Bloomberg, AP, etc.) — fatal. Game
  client shows only the hostname; any byline leakage would imply
  unauthorized republication.
- **Politics / violence / partisan terms** — fatal. Game is rated 10–20
  and non-political.

Plus structural checks: non-empty per band, ≤ 140 chars (warning), no
URLs / no emails, three bands must differ in wording.

Fatal violations cause the fetcher to discard the AI rewrite and retry
once with a stricter system prompt. Two consecutive fatals abort the
run for that week (no row written). Warnings are stored on the row for
the reviewer's screen.

## Failure modes + game-client behavior

The game client (`maybeFireWeeklyBriefing` in `GameContext.tsx`)
ALWAYS produces a working synthetic briefing first, then attempts the
fetch in parallel. On ANY of the following failure modes the synthetic
fires unchanged:

- Flag off (`WEEKLY_BRIEFING_REAL_WORLD_ENABLED = false`).
- Network failure, timeout (default 2.5s), CORS, etc.
- HTTP 404 (no approved row).
- HTTP 5xx (server down or DB error).
- Schema mismatch (server returns malformed JSON).
- `themeId` mismatch (server's row was written for a different theme
  than the client's deterministic resolution — extremely rare; defends
  against a stale post-deploy theme list mismatch).

Only when a 2xx with a schema-valid payload AND matching themeId
arrives does the headline get overridden. Telemetry event
`weekly.briefing.realWorldShown` fires with `{ isoWeek, themeId,
sourceDomain }` — the absence of this event on a week the flag is on
indicates a fallback path.

## Known sharp edges + follow-up tasks

- **Theme metadata duplication**: the script's `WEEKLY_THEMES_MIN`
  list is a hand-mirror of `artifacts/gamifinancial/src/data/weeklyThemes.ts`.
  When that list changes, this one must be updated. A follow-up task
  to extract a shared `@workspace/weekly-briefing` lib is filed.
- **No row staleness check**: if a reviewer approves a Week-22 row
  during Week-23, the game still serves it (the public endpoint only
  filters on `isoWeek`). In practice the cron runs on Monday so this
  is fine, but worth re-checking before turning the client flag on.
- **No reviewer UI**: this MVP ships with curl-only admin endpoints.
  A simple internal review page is filed as a follow-up.
- **Single-region AI proxy**: the fetcher script uses the Replit AI
  proxy. If the proxy is unhealthy on Monday morning, no pending row
  is created and the synthetic fallback continues silently. Re-run
  the script after the proxy recovers.
