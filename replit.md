# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains the Gamifinancial educational finance game web app.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5 (api-server, currently unused by game)
- **Database**: PostgreSQL + Drizzle ORM (provisioned but unused by game — placeholder for Firebase later)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Gamifinancial (`artifacts/gamifinancial`) — main app at `/`
- **Type**: React + Vite web app
- **Purpose**: Educational finance adventure simulator for ages 10–20
- **Task #43 — Real-world flavor overlay (DONE; feature-flagged OFF by default)**: Sits on top of Task #42's synthetic Weekly Royal Briefing without changing engine math.
  - `src/config/designRules.ts`: `WEEKLY_BRIEFING_REAL_WORLD_ENABLED=false` (kill switch), `WEEKLY_BRIEFING_REAL_WORLD_FETCH_TIMEOUT_MS=2500`, `WEEKLY_BRIEFING_REAL_WORLD_ENDPOINT="/api/weekly-briefing/current"`.
  - `src/services/telemetry.ts`: added `weekly.briefing.realWorldShown` (props: `{ isoWeek, themeId, sourceDomain }`).
  - `src/context/GameContext.tsx` `maybeFireWeeklyBriefing`: refactored to fetch the override BEFORE enqueuing. Idempotent via `weeklyBriefingInFlightRef` (dedupes concurrent dashboard remounts). `AbortController` timeout. Validates: 2xx, JSON parse, `themeId` matches client's deterministic pick, `headlinePerBand` has all 3 string bands, `sourceDomain` is a string. ANY failure path enqueues the synthetic. Only the headline copy is overridden — `themeId / conditionId / amplifierText / amplifiedBuildingIds / weekLabel` and the passive perk boost remain owned by the client. `weekly.briefing.realWorldShown` fires only when override actually applied.
  - DB: `lib/db/src/schema/weeklyBriefings.ts` (`weekly_briefings` table, PK `iso_week`). Columns: `themeId`, `conditionId`, `status` (pending|approved|rejected), `headlinePerBand` (jsonb), `sourceUrl/Domain/Title`, `rawAiResponse`, `lintWarnings` (jsonb), `createdAt`, `reviewedAt`, `reviewerNote`, `approvedBy` (from `X-Reviewer-Id` header — audit trail). Migrated via `pnpm --filter @workspace/db run push`.
  - OpenAPI (`lib/api-spec/openapi.yaml`): 4 new endpoints (1 public, 3 token-gated): `GET /weekly-briefing/current?isoWeek=`, `GET /weekly-briefing/admin/pending`, `POST /weekly-briefing/admin/{isoWeek}/approve|reject`. Shared `ReviewerNoteBody` schema avoids generated-symbol collision. `adminToken` bearer security scheme.
  - Server (`artifacts/api-server/src/`):
    - `lib/anthropic.ts` — lazy Anthropic SDK client wired to `AI_INTEGRATIONS_ANTHROPIC_BASE_URL/_API_KEY` (Replit AI proxy). `REWRITE_MODEL = "claude-sonnet-4-6"`.
    - `lib/weeklyBriefingSources.ts` — hardcoded RSS whitelist `SOURCES_BY_CONDITION` (bls.gov / federalreserve.gov / sec.gov / eia.gov, US-anchored nonpartisan public-sector feeds, mapped per EconomicConditionId — covers all 7 client conditions). AP/Reuters intentionally excluded (lint already bans publisher names). `isAllowedDomain()` guard reused by the post-AI lint.
    - `lib/weeklyBriefingAi.ts` — `rewriteHeadline()` calls Claude with strict JSON-only system prompt + Zod (`zod/v4`) schema validation. `strict` retry flag tightens the prompt for the second attempt. AI never sees publisher names (only RSS title + theme metadata).
    - `lib/weeklyBriefingLint.ts` — mirrors client's `BANNED_TIER_WORDS`, adds `BANNED_PUBLISHER_NAMES` (Reuters/Bloomberg/AP/etc.) and `BANNED_TOPIC_WORDS` (politicians/parties/war/violence/abortion/etc.). Fatal: URL/email leak, identical headlines across bands, empty band, banned word match. Warning-only: length > 140.
    - `middlewares/adminAuth.ts` — `timingSafeEqual` bearer-token check against `WEEKLY_BRIEFING_ADMIN_TOKEN` env var. Unset = all admin endpoints return 401 (kill switch). Also reads optional `X-Reviewer-Id` header (trim + 80-char cap) onto `req.reviewerId`; routes persist it as `approvedBy` on approve/reject.
    - `routes/weeklyBriefing.ts` — wired into `routes/index.ts`. Public `/current` filters strictly on `status = approved`. Admin endpoints validate ISO-week regex, parse note body, reject 409 if not pending.
  - Fetcher script (`artifacts/api-server/scripts/fetchWeeklyBriefing.ts`, scheduled via `pnpm --filter @workspace/api-server run weekly-briefing:fetch`): resolves current ISO week + theme (deterministic; `WEEKLY_THEMES_MIN` is a hand-mirrored copy of the 16 client themes in `weeklyThemes.ts` with identical ids/conditionIds/ORDER — a startup `CLIENT_THEME_COUNT` guard throws loudly if the list drifts). Idempotent insert (skips if row exists for week), tries RSS sources in order, calls `rewriteHeadline()` with one retry on fatal lint, inserts pending row. Flags: `--iso-week=`, `--theme-id=`, `--dry-run`. Added `tsx` devDep.
  - Runbook: `artifacts/api-server/docs/weekly-briefing-runbook.md` (3 kill switches, required secrets including `WEEKLY_BRIEFING_ADMIN_TOKEN`, weekly playbook, RSS whitelist rationale, post-AI lint summary, client failure-mode matrix, known sharp edges).
- **State**: Centralized React Context (`src/context/GameContext.tsx`), persisted to LocalStorage (schema **v10** — v3 added Phase-0 reward fields, v4 added cadence persistence, v5 added the Kingdom Upgrade Layer, v6 added onboarding tutorial fields, v7 added `royalAdvisorId`, v8 added `kingdomCompleteCelebrated` one-shot flag for Task #34, v9 added `kingdomCompletedAt: { turn; earnedAt } | null` for Task #37, v10 adds `lastWeeklyBriefingIsoWeek: string | null` for Task #42's Weekly Royal Briefing — v9→v10 backfills `null` so the next dashboard mount fires the first briefing of the current ISO week)
- **Task #42 — Weekly Royal Briefing (DONE)**: ISO-week-keyed synthetic "weekly" cadence (wall-clock, not turn-based) layered on top of the existing news-scroll bias system.
  - `src/data/weeklyThemes.ts`: 16 themes (each `{ id, name, conditionId, headlinePerBand, amplifiedBuildingIds, amplifierLabel }`) mapping across 7 `EconomicConditionId`s. `getIsoWeekKey(date?)` → `YYYY-Www` (ISO 8601 Monday-start week, UTC-anchored). `getThemeForIsoWeek(key)` is **globally deterministic**: picks `themes[hash(key) % 16]` and uses `getPriorIsoWeek(key)` (W-1 calendar arithmetic — NEVER player state) for collision-avoid rotation, so every player on Earth resolves the same theme for a given calendar week regardless of whether they skipped weeks. `formatIsoWeekLabel`, `WEEKLY_PERK_BOOST_FACTOR=1.25`.
  - `src/config/designRules.ts`: `WEEKLY_BRIEFING_ENABLED=true` flag (gated for Task #43 kill switch).
  - `src/services/telemetry.ts`: added `weekly.briefing.shown` + `weekly.briefing.perkBoostApplied`.
  - `src/lib/persistence.ts`: bumped to **v10**. `PersistedSaveV10` + `upgradeV9toV10` add `lastWeeklyBriefingIsoWeek: string|null` AND `lastWeeklyBriefingThemeId: string|null` (both default to `null`). Validator + `buildInitialPlayer` + save payload all backfill both fields.
  - `src/services/buildingPerks.ts`: `tickPassiveIncome(player, weeklyBoost?)` now takes an optional `{ buildingIds, factor }`. Boost is applied per-source for matching buildings; result exposes `weeklyBoostExtra` + `weeklyBoostBuildingIds` for telemetry.
  - `src/context/GameContext.tsx`: `PendingReward` extended with a `weeklyBriefing` variant carrying `themeId / isoWeek / conditionId / headline / biasedCardCount / amplifierText / amplifiedBuildingIds / weekLabel`. `PlayerState.lastWeeklyBriefingIsoWeek` + `PlayerState.lastWeeklyBriefingThemeId` both persisted so the dashboard chip + per-turn passive boost recover the exact fired theme without re-deriving. New action `maybeFireWeeklyBriefing()` is idempotent per ISO week per save: if the week rolled, it picks the calendar-deterministic theme, appends the reward to the queue (strictly additive — turn-based newsScrolls already queued still play out, with their own bias), stamps both week key + themeId, and fires `weekly.briefing.shown`. **Bias activation is deferred**: `dismissPendingReward` seeds `activeCondition` from the weekly's `conditionId / headline / biasedCardCount` only when the weekly reveal is consumed, so the scroll copy a player sees always matches the condition that's actually biasing swipes. Engine's per-turn `tickPassiveIncome` call resolves the weekly boost from the persisted themeId (gated on the stored week still matching the current ISO week) and fires `weekly.briefing.perkBoostApplied` whenever the boost actually adds coins.
  - `src/components/NewsScrollReveal.tsx`: new `variant?: "turn" | "weekly"` + `weekLabel?` + `amplifierText?` props. Weekly variant renders a "Weekly Briefing" masthead + amber amplifier chip on top of the existing scroll layout; respects `prefersReducedMotion`.
  - `src/screens/KingdomDashboardScreen.tsx`: mount-effect calls `maybeFireWeeklyBriefing()`; adds explicit `weeklyBriefing` branch in the pending-reward overlay (rendering `NewsScrollReveal variant="weekly"`); pinned amber "⚡ This Week: …" chip under the Mission pill, gated on both the stored week key matching the current ISO week AND a stored themeId (resolved via `getWeeklyTheme(id)`) so it can never spoil the reveal and always agrees with the fired theme.
  - `src/services/contentLinter.ts`: weekly themes lint pass (ban tier words on `name` / `amplifierLabel` / every `headlinePerBand.*`; require all 3 `REQUIRED_AGE_BANDS` present; vocab + acronym checks per band).
  - `/demo/weekly-briefing` route (`WeeklyBriefingDemoScreen.tsx`) bypasses GameProvider — picker for age band + theme cycler, previews the "real" current ISO-week theme and amplifier alongside the manually-cycled one.
- **v3 patch — Kingdom Upgrade Layer (IN PROGRESS — Task A foundation merged)**:
  - `src/services/coinAwards.ts`: central `awardCoins(currentCoins, amount, source)` helper used by all 10 coin-award sites. Fires `coins.threshold.crossed` at 100/250/500/1000/2500. `CoinAwardSource` union covers all earn paths + future "passive" + "building.refund".
  - `src/data/kingdomBuildings.ts`: 8 buildings × 3 tiers. `BuildingPerk` discriminated union (15 kinds). `getBuilding`, `nextPurchasableTier`, `collectActivePerks`. Watchtower T2 = delayed-consequence timing; Bank T2 = stronger per-Save-advisor drip; Castle Wing T3 = display-only title.
  - `src/lib/persistence.ts`: v4→v5 migration backfills `coinsLifetimeEarned` to current coins (lower bound); `coinsLifetimeSpent` starts at 0. `validateOwnedBuildings` drops unknown IDs and clamps tier to 1|2|3.
  - `src/services/contentLinter.ts`: extended to enforce tier monotonicity (cost strict-increasing, unlockLevel non-decreasing per building) + ban tier words + all 3 age bands present in `name` / `description.*` / `tiers[].preview.*`.
  - `src/context/GameContext.tsx`: `purchaseBuildingTier(buildingId)` — single funnel-defining action. Re-checks affordability/level/max-tier server-side (stale UI can't produce a free purchase). Updates `coins`, `coinsLifetimeSpent`, `ownedBuildings[id]`. Fires `building.purchased` with `firstEverPurchase` flag (lights up the "time to first build" KPI).
  - `src/screens/BuildKingdomScreen.tsx`: 8-building grid, per-card next-tier preview, "Build Tier N" CTA disabled when locked/unaffordable, "★ Maxed" badge at T3. Coin balance pinned in header. `build.opened` telemetry on mount.
  - Dashboard: amber "🏗️ Build Kingdom" CTA above Royal Advisors, with built-count chip.
  - **Deferred (Task A polish — not blockers)**: Step 7 KingdomUpgradeReveal overlay animation, Step 8 KingdomScene visual wiring of owned buildings. Purchase + persistence + telemetry all work today; these are visual upgrades on top.
- **State (legacy summary)**: Centralized React Context (`src/context/GameContext.tsx`), persisted to LocalStorage (schema v3 — Phase 0 added `advisorsCollected`, `equippedAdvisors`, `cosmeticsOwned`, `equippedCosmetics`, `bossesDefeated`, `impulseScore`; prep fields preserved for now)
- **v2 refactor (in progress)**: Phases 0–4 merged. Hard design rules in `src/config/designRules.ts`. Content linter at `src/services/contentLinter.ts`, run via `pnpm --filter @workspace/gamifinancial run lint:content` (also gated inside `typecheck`). Coverage report via `coverage:content`. Telemetry shim at `src/services/telemetry.ts`. User prefs (mute, reduced motion) at `src/services/userPreferences.ts`. GameEvent discriminated union at `src/types/gameEvent.ts`.
- **Phase 5 — Mini-games & bosses (DONE)**: Coin Catcher mini-game (gated by Hustle Cousin invite) + 4-boss roster with mode-appropriate encounters.
  - `src/config/phase5Tuning.ts`: `COIN_CATCHER_RULES` (20s, fall ms, spawn ms, coin/bill values), `BOSS_QUEST_THRESHOLD=3`, `INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD=10`, `COIN_CATCHER_FIRST_INVITE_TURN=8`, `rollNextCoinCatcherGap()` (8±2 turns).
  - `src/data/bosses.ts`: 4-boss registry — Debt Dragon (Banking Bay, payment-priority puzzle), FOMO Phantom (Investment Island, swipe-resist gauntlet — reuses `SwipeDecisionCard`), Scam Shadow (Fund Manager Arena, spot-the-red-flag dialogue), Inflation Hydra (Business Factory, rising-prices reallocation — reuses `ResourceAllocationChallenge`). Each boss exposes `id`, `world`, `mechanic`, `emoji`, `rewardXp`, `rewardCoins`. `getBoss(id)` lookup.
  - `src/data/{debtDragonData,fomoPhantomData,scamShadowData,inflationHydraData}.ts`: per-boss content (rounds/cards/scenes), all age-band aware via Royal Advisor voice; no tier words.
  - `src/data/coinCatcher.ts`: spawn weights + win-state copy.
  - Mini-game cadence: `nextMiniGameDueAt` (transient) starts at turn 8. In `continueAfterConsequence` priority is completion > strategy score > mini-game > dashboard — strategy takes precedence on overlap so it never gets skipped; mini-game defers to the next consequence in that case (no reroll). When mini-game fires alone we re-roll `turn + rollNextCoinCatcherGap()` BEFORE navigating so a refresh during the invite can't keep re-firing it. On rehydrate we deterministically snap to the next multiple of `COIN_CATCHER_FIRST_INVITE_TURN` > saved.turn (refresh can't defer indefinitely; persistent storage of the rolled gap is tracked as follow-up). Hustle Cousin invite (`HustleCousinInvite.tsx`) gates entry; decline = no reward, accept = `CoinCatcherGame.tsx`. `completeCoinCatcher(coins)` banks reward (telemetry `minigame.completed`); `skipCoinCatcher()` fires `minigame.skipped`. Both navigate back to dashboard.
  - Boss encounters: new `Screen` cases `coinCatcher` + `bossEncounter`; new transient `activeBossEncounter: { bossId } | null`. `startBossEncounter(bossId)` routes to `BossEncounterScreen` (intro → play → result shell) which dispatches by `boss.mechanic` to `DebtDragonBattle` / `FOMOPhantomBattle` / `ScamShadowBattle` / `InflationHydraBattle`. `markBossPlayStarted()` is the single source of truth for `boss.attempted` telemetry + duration anchor (called from Begin, NOT from intro), so intro retreats stay out of the funnel. `completeBossEncounter(won, score, retreated)` — retreat = silent exit, loss = telemetry `boss.lost` with `durationMs`, win on first defeat = award `rewardXp` + `rewardCoins`, push to BOTH `bossesDefeated` (Phase 0) and `defeatedBosses` (legacy) for back-compat; emits `boss.completed` with `durationMs` + `firstDefeat`. Re-defeats are no-op rewards but still telemetry.
  - Gating (`getBossUnlocked`): per-world bosses unlock after `BOSS_QUEST_THRESHOLD` (3) quests completed in their home world; Inflation Hydra unlocks after `INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD` (10) total quests across all worlds.
  - `KingdomMapScreen` renders a new `Phase5BossCard` under each WorldZoneCard (anchored by `BOSSES.find(b=>b.world===world.name)`) with progress dots, locked/unlocked/defeated states, XP/coin chips, and reduced-motion-safe wobble. Calls `startBossEncounter(boss.id)`.
  - `/demo/phase-5` route (`Phase5DemoScreen.tsx`) bypasses GameProvider — picker for age band + Coin Catcher / each boss; lets you preview every encounter mode in isolation.
  - Telemetry shim: added `boss.lost` event name.
  - All reveal/transition components respect ≤2.0s cap and `prefersReducedMotion`.
- **Phase 4 — Reward systems (DONE)**: Three reward channels feed a pending-reward queue rendered as overlays from the dashboard.
  - `src/data/advisors.ts`: 12 advisor cards (id, name, emoji, principle×3 bands, capped buff). `pickAdvisorForPack` weights toward unowned. `MAX_EQUIPPED_ADVISORS=2`, `DUPLICATE_ADVISOR_COIN_VALUE=25`.
  - `src/data/cosmetics.ts`: 21 items × 4 slots (flag/banner/badge/buildingSkin). Zero stat impact. `pickCosmeticForChest` weights toward unowned. `COSMETIC_CHEST_QUEST_MILESTONE=5`.
  - `src/data/economicConditions.ts`: 7 conditions with stat modifiers + per-band headline pools + `NEWS_SCROLL_INTERVAL_TURNS=7` + `CONDITION_DURATION_CARDS=3`. `pickCondition` avoids repeat; `pickHeadline` per band.
  - `src/services/advisorBuffs.ts`: `applyEquippedBuffs(delta, xp, coin, equippedAdvisorIds)` sums per-stat-fraction / xp / coin buffs across equipped advisors and re-clamps totals to `±MAX_ADVISOR_BUFF_FRACTION` (3%).
  - Cadence: advisor pack every 5 turns, news scroll every 7±1 turns (re-armed with jitter), cosmetic chest every 5 *new* completed quests in the same world. All wired into `submitSwipeDecision`, prep-variant path of `submitPrep`, and `submitAnswer`.
  - Active condition biases the next 3 cards' base delta (decremented per swipe; cleared at 0). All transient on `GameState`.
  - Reveal components ≤2.0s with `prefersReducedMotion` fast-paths: `AdvisorPackReveal` (sealed pack, shows duplicate=25🪙 BEFORE open), `NewsScrollReveal` (newspaper unfurl with Newspaper Editor byline), `CosmeticChestReveal` (chest open).
  - `AdvisorCollectionScreen` (12-slot grid, equip ≤2 with FIFO eviction), `WardrobeScreen` (per-slot equip, "no stat impact" disclaimer), `Phase4DemoScreen` at `/demo/phase-4` (bypasses GameProvider; cycles all 3 reveals + age-band picker).
  - `KingdomScene` accepts `equippedFlagEmoji` / `equippedBannerEmoji` / `equippedBadgeEmoji`; dashboard resolves them from `equippedCosmetics` + `getCosmetic()`.
  - `contentLinter` lint pass extends to ADVISOR_CARDS / COSMETIC_ITEMS / HEADLINES (ban tier words, require all 3 age bands).
  - Persistence v3 already had `advisorsCollected` / `equippedAdvisors` / `cosmeticsOwned` / `equippedCosmetics`; no schema bump.
- **Phase 3 — Character & voice (DONE)**: Royal Advisor is the primary narrator across the game.
  - `src/data/royalAdvisor.ts`: Magnus (default) + 2 alt name candidates; `expressionFromDelta()` maps the chosen-side stat delta to one of `neutral | pleased | worried | exasperated`; badge/ring/glow maps drive the post-swipe overlay.
  - `src/data/impulseMonster.ts`: `computeImpulseDelta(baseDelta)` summarises a turn's "impulsiveness" (risk/debt/mood up = impulse up; savings up = impulse down). Threshold of 3 fires a one-shot popup. 12 taunts + 6 sulks per age band; `impulseScoreToVisuals()` interpolates mascot scale/saturation/glow.
  - `src/data/characters.ts`: 5 cameo NPCs added (FOMO Friend, Wise Grandma, Hustle Cousin, The Boss, Rival Merchant) with `isCameo: true`. Exports `CAMEO_CHARACTERS` / `CAMEO_COUNT`.
  - `src/types/interactions.ts`: optional `speaker?: string` added to `SwipeEvent`. All 30 swipe cards in `swipeEvents.ts` were tagged with a speaker (FOMO=5, Wise Grandma=10, Hustle Cousin=5, The Boss=4, Rival Merchant=6).
  - `AdvisorReaction.tsx` rewritten to render Royal Advisor portrait + expression badge. `SwipeDecisionCard.tsx` now shows a speaker chip (top-left) and a Royal Advisor "watching" chip (bottom-right) on every card.
  - `ImpulseMonsterMascot.tsx` (persistent, bottom-right of dashboard) + `ImpulseTauntPopup.tsx` (one-shot popup keyed on `seq`).
  - `GameContext`: new transient `lastImpulseEvent: { kind, line, seq }` on `GameState`; impulse score updated on both swipe + prep submission. Persisted `player.impulseScore` (already existed since Phase 0) is now actually mutated.
  - Dashboard ("Advisors met X/5" chip with greyed cameo emoji row) + always-mounted mascot + popup driven by `state.lastImpulseEvent.seq`.
  - `/demo/phase-3` route (`Phase3DemoScreen.tsx`) bypasses GameProvider and exposes sliders for stat delta, impulse score, and age band so every expression / mascot state / taunt+sulk band can be previewed in one place.
  - Voice pass: all 60 per-card `advisorReaction` lines (left+right across all 30 swipe cards) rewritten in Magnus's voice — warm, dry, observational, faintly amused, never preachy. Past-tense observation rather than future-tense lecture; no "should/shouldn't" instructions.
- **Phase 1 — Reigns pivot (DONE)**: Main loop is now swipe-only.
  - 30 swipe cards (`src/data/swipeEvents.ts`): 18 standalone + 4 arcs × 3 cards + 1 prep-variant. Arcs branch from card 1 via `branchKey`. Each card has `advisorReaction` + `consequencePreview` per side, optional `delayedConsequence` (fires N turns later).
  - Engine (`src/context/GameContext.tsx`): `startNextTurn` pulls from swipe pool — arc-resume first, then `pickNextSwipeEvent`. `submitSwipeDecision` applies merged delta (base + delayed-fires this turn), tracks arc step, queues new delayed consequences. Prep no longer auto-fires on `nextPrepDueAt`; it surfaces as a swipe variant whose 4 buttons reuse `PREP_STRATEGIES`.
  - Persistence (`src/lib/persistence.ts`): `EVENT_ID_REMAP` populated with 17 legacy `ec-*` → swipe-card IDs; `validatePlayer` knownEventIds expanded to include `SWIPE_EVENTS`.
  - Telemetry: `card.shown`, `choice.made`, `arc.started/completed/abandoned`, `prep.chosen`, `delayed.fired`.
  - UI: `SwipeDecisionCard` adds card-stack peek + consequence-preview chips + reduced-motion respect. New `AdvisorReaction` overlay (≤1.2s, hard-capped by design rule) plays between swipe and consequence. `ConsequenceScreen` strips "Why This Matters" panels. `PrepScreen` "Risk management..." pre-choice text removed.
  - `/demo/phase-1` route (`src/screens/Phase1DemoScreen.tsx`) — self-contained 5-card seeded deck (incl. one mini-arc) that bypasses GameProvider so saved games stay untouched.
- **Primary loop**: "Money Kingdom Simulator" — Adventure Simulator with 3 interaction modes:
  1. **Swipe Decisions** (Reigns-style): Card-based left/right choices with drag gestures. 40% chance per turn via `startNextTurn`. Data in `src/data/swipeEvents.ts` (5 events). Component: `SwipeDecisionCard`.
  2. **Resource Allocation** (SimCity-style): Budget allocation across buckets with +/- controls. Accessed from Kingdom Map "Resource Challenges" section. Data in `src/data/allocationChallenges.ts` (3 challenges). Component: `ResourceAllocationChallenge`.
  3. **Dialogue RPG** (Pokémon/Fire Emblem-style): Character speech bubbles with reply choices. Used for boss battles (Impulse Monster). Data in `src/data/bossBattles/impulseMonsterBattle.ts` (3 rounds). Components: `DialogueSceneView`, `SpeechBubble`, `ReplyChoiceBubble`, `BossBattleScene`.
- **Flow**: Onboarding → Kingdom Dashboard → (Prep moment, every 3-5 turns) → Event (swipe or legacy) → Consequence → (Strategy Score every 5 turns) → Dashboard
  - 9 living-kingdom stats (Health, Cash, Savings, Debt, Investment, Business, Risk, Mood, Opportunity), all 0–100
  - Random event engine: legacy fixed events + 17 age-aware Main Story event concepts (`src/data/ageAwareConcepts.ts` → resolved by `src/data/ageContent.ts`), each with Explorer (10-13) / Builder (14-17) / Analyst (18-20) variants
  - 5-turn cycle: personal → business → world → investment → macro
  - Each event has decisions with stat deltas, narrative consequence, educational box, and "Why This Matters in Real Life" insight
  - Strategy Score every 5 turns: 5 dimensions + total + grade
  - **"Prepare Before the Storm"** (`src/data/prepStrategies.ts`): every 3–5 turns, player picks a prep strategy
- **Secondary loop**: Worlds & Quests (accessible from dashboard)
  - Kingdom Map with 5 worlds + new Resource Challenges section + dialogue-based boss battles
  - Legacy fixed quests + 15 age-aware quest concepts
  - Fund Manager portfolio simulator
  - Boss battle (Impulse Monster) uses dialogue mode with 3 rounds of character speech
- **Age bands**: Explorer (10-13), Builder (14-17), Analyst (18-20) — all content adapts
- **Services** (`src/services/`):
  - `decisionOutcomeEngine.ts` — resolves swipe outcomes, adapts for age band
  - `resourceAllocationEngine.ts` — calculates allocation deltas, adapts for age band
  - `dialogueEventAdapter.ts` — adapts dialogue scenes for age band
  - `statDeltaFormatter.ts` — formats stat changes for display
- **Types** (`src/types/interactions.ts`): SwipeEvent, AllocationChallenge, DialogueScene, StatDelta, etc.
- **Characters** (`src/data/characters.ts`): Character registry for dialogue scenes
- **Data**: All mock data in `src/data/` (no backend calls)
- **Tone**: Youth-safe, educational, non-political, no graphic content

### API Server (`artifacts/api-server`) — `/api`
- Express server, currently only has health endpoint
- Comment: Firebase integration points to be added here later

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## File Structure (Gamifinancial)

```
artifacts/gamifinancial/src/
├── App.tsx                     # Root router — switches between screens
├── context/
│   └── GameContext.tsx         # All game state, 3 interaction mode dispatchers
├── types/
│   └── interactions.ts         # SwipeEvent, AllocationChallenge, DialogueScene types
├── data/
│   ├── quests.ts               # 12 mock quests + world definitions
│   ├── avatars.ts              # 3 avatars + age band definitions
│   ├── characters.ts           # Character registry for dialogue
│   ├── swipeEvents.ts          # 5 swipe decision events
│   ├── allocationChallenges.ts # 3 resource allocation challenges
│   ├── bossBattles/
│   │   └── impulseMonsterBattle.ts  # 3 dialogue rounds for boss
│   └── fundManager.ts          # Portfolio presets, macro events, scoring
├── services/
│   ├── decisionOutcomeEngine.ts    # Swipe outcome resolution
│   ├── resourceAllocationEngine.ts # Allocation delta calculation
│   ├── dialogueEventAdapter.ts     # Dialogue age adaptation
│   └── statDeltaFormatter.ts       # Stat change formatting
├── components/
│   ├── SwipeDecisionCard.tsx       # Draggable swipe card
│   ├── StatChangeBurst.tsx         # Animated stat change display
│   ├── ConsequenceReveal.tsx       # Post-decision consequence reveal
│   ├── ResourceAllocationChallenge.tsx # Budget allocation UI
│   ├── ResourceBucket.tsx          # Individual allocation bucket
│   ├── DialogueSceneView.tsx       # Dialogue scene container
│   ├── SpeechBubble.tsx            # Character speech bubble
│   ├── ReplyChoiceBubble.tsx       # Player reply option
│   └── BossBattleScene.tsx         # Dialogue-based boss battle
└── screens/
    ├── OnboardingScreen.tsx        # Age band + avatar selection
    ├── DashboardScreen.tsx         # Main kingdom dashboard
    ├── SwipeEventScreen.tsx        # Swipe decision screen
    ├── AllocationChallengeScreen.tsx # Allocation challenge screen
    ├── DialogueSceneScreen.tsx     # Standalone dialogue screen
    ├── KingdomMapScreen.tsx        # World map + resource challenges + boss
    ├── BossBattleScreen.tsx        # Boss battle (dialogue or legacy quiz)
    ├── QuestScreen.tsx             # Multiple-choice quest UI
    ├── FeedbackScreen.tsx          # Result, explanation, rewards
    └── FundManagerScreen.tsx       # Portfolio simulator
```

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
