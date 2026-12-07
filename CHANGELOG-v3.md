# GamiFynancial v3 Patch — Kingdom Upgrade Layer + Onboarding

Three sequential tasks (A → B → C) shipped over three project tasks.

## TL;DR
- New 8-building **Kingdom Upgrade Layer** gives coins a purpose.
- Every building tier now does something — passive income, perk slots, boss unlocks, stat floors, mini-game tuning.
- Brand-new players get a guided **90-second tutorial** that ends with one building built, one advisor equipped, and a clear mission.
- Every coin award now shows a **source tooltip** and plays a short coin-clink. Dashboard primary nav rebalanced to **Play · Build · Quests**.

## Task A — Kingdom Upgrade Layer foundation
- New `src/data/kingdomBuildings.ts`: 8 buildings × 3 tiers each, with a discriminated-union `BuildingPerk` taxonomy (15 perk kinds). `getBuilding`, `nextPurchasableTier`, `collectActivePerks`.
- New `src/services/coinAwards.ts`: central `awardCoins(coins, lifetimeEarned, amount, source)` helper used by **all 10** coin-award sites. Returns `{ coins, coinsLifetimeEarned }` so call sites can spread directly into the player record — lifetime tracking cannot drift.
- `coins.threshold.crossed` telemetry at 100 / 250 / 500 / 1000 / 2500.
- Persistence schema **v4 → v5**: adds `ownedBuildings`, `coinsLifetimeEarned` (backfilled to current coins as a lower bound), `coinsLifetimeSpent`. `validateOwnedBuildings` drops unknown IDs and clamps tier to 1/2/3.
- `purchaseBuildingTier(buildingId)` in `GameContext` — single funnel-defining action. Re-checks affordability + level + max-tier server-side so a stale UI can't produce a free purchase. Fires `building.purchased` with `firstEverPurchase` flag (lights up the "time to first build" KPI).
- `src/screens/BuildKingdomScreen.tsx` — 8-building grid, per-card next-tier preview, "Build Tier N" disabled when locked / unaffordable, "★ Maxed" at T3. `build.opened` on mount.
- Dashboard: amber "🏗️ Build Kingdom" CTA above Royal Advisors with built-count chip.
- `contentLinter` extended to enforce tier-word ban + age-band completeness across all 8 buildings, and tier monotonicity (cost strict-increasing, unlockLevel non-decreasing per building).

## Task B — Perks wired into the engine
- New `src/services/buildingPerks.ts`: single perk surface used by the rest of the engine. Helpers: `getMaxAdvisorSlots`, `tickPassiveIncome`, `getBossUnlockedByBuilding`, `getCardPoolUnlocks`, `getCoinCatcherTurnsOff`, `getCoinCatcherCoinBonus`, `getQuestXpBuff`, `getStatFloors`, `getImpulseSuppressionPercent`, `isCosmeticSlotUnlocked`, `hasKingdomSageTitleSlot`, `showsDelayedConsequenceTiming`, `hasVocabGlossary`. **Stacking rules**: `coinPerTurn` supersedes within a building (top tier wins); slot / bonus perks are additive; stat floors and impulse suppression take MAX.
- `applyDelta(stats, delta, floors?)` accepts an optional per-stat lower bound. Wired at all 5 mutation sites (event / swipe / allocation / dialogue / boss-dialogue cumulative).
- `rollNextCoinCatcherGap(turnsOff?)` accepts a per-call gap reduction.
- `GameState.lastPassiveIncome: PassiveTickResult | null` added. `startNextTurn` calls `tickPassiveIncome` → `awardCoins("passive")` → `passive.income.ticked` telemetry.
- `submitAnswer` applies School T2 `questXpBuff` (`Math.round(xp * (1 + buff))`).
- `equipAdvisor` cap derived from `getMaxAdvisorSlots(ownedBuildings)`; FIFO eviction preserved.
- `getBossUnlocked` OR-combines veteran defeats (`bossesDefeated` + `defeatedBosses`) and building unlocks (Harbor T3 → FOMO Phantom, Workshop T3 → Inflation Hydra, Bank T3 → Debt Dragon). Quest-threshold path still works for non-builders.
- Coin Catcher gap subtracts `getCoinCatcherTurnsOff`. `completeCoinCatcher` applies Workshop T2 `extraCoinsPerCatcherCoin` (approxCount via value/5).
- Impulse threshold path applies Temple T2 `impulseTauntSuppression` percent — lowers FREQUENCY (probabilistic), not severity.
- `SwipeEvent.poolId?` optional field. `pickNextSwipeEvent(recent, unlockedPoolIds?)` filters pool-tagged cards. No cards declare a poolId yet — filter is a no-op until content authoring.
- New `src/components/MissionModal.tsx`. Dashboard renders a "🏰 X/8 · 👥 Y/12 · Mission" pill at the top of the scroll feed; tapping opens the modal. Passive-income subline (`+N coins from <buildings>`) renders on turns where an income-bearing building paid out.
- `AdvisorCollectionScreen` reads the derived slot cap. `WardrobeScreen` hides flag / banner slots until Castle Wing unlocks them (with a one-line hint).

## Task C — Onboarding tutorial + polish
- Persistence schema **v5 → v6**: adds `onboardingCompleted`, `onboardingStep`, `firstBuildingPurchasedAt?`. Migration defaults `onboardingCompleted = true` for existing saves — **veterans skip the tutorial entirely**. Brand-new saves start at step 0.
- New `Screen` case `"tutorial"` + `TutorialScreen.tsx` state machine. After the existing `OnboardingScreen` finishes age + avatar + welcome, the controller routes through:
  1. Tutorial card 1 (`tutorial-letter`) — both choices succeed, Magnus reacts warmly.
  2. Tutorial card 2 (`tutorial-spare-coin`) — KingdomScene reacts visibly to either choice.
  3. First Build moment — starter-grant 50 coins if balance < 50 (`onboarding.starter_grant`), then purchase Market Stall via the same `purchaseBuildingTier` pipeline. Fires `KingdomUpgradeReveal`.
  4. First Advisor Pack — `pickAdvisorForPack` accepts an optional `forceId`; the tutorial pins this one pack to **Compound Carl** and auto-equips after the reveal.
  5. Goal screen — "Build all 8 upgrades, collect all 12 advisors, become a Finance Legend." Continue sets `onboardingCompleted = true` and fires `onboarding.completed`.
- Tutorial cards live in `src/data/tutorialCards.ts`, NOT in `SWIPE_EVENTS`. They cannot leak into `seenEventIds`, the news / coin-catcher / strategy cadences, or story-completion progress.
- New `src/components/CoinAwardToast.tsx` — fixed-position floating "+N 🪙 (source)" tooltip mounted globally. Sources rendered with friendly labels: `swipe`, `quest`, `Coin Catcher`, `royal starter gift`, `duplicate advisor`, building names for passive income, etc. Fades ≤1.5s (≤200ms under reduced motion).
- Coin SFX: new `coinAward` oscillator tone (slightly brighter than the existing `coin` so passive ticks stay distinguishable from mini-game pickups). Respects `userPreferences.muted`.
- `GameState.lastCoinAward: { amount, source, seq, passiveBuildingIds? } | null` added. Every `awardCoins` call site now sets `lastCoinAward` and plays the SFX through a single helper.
- Dashboard nav rebalance: 3 equal-weight primary buttons — **Play · Build · Quests** — and a smaller secondary row for Wardrobe + Advisors.
- First dashboard visit after the tutorial pulses the Build button once.
- Telemetry: new event names `onboarding.step`, `onboarding.starter_grant`, `onboarding.completed`, `coin.award`.
- Content linter extended to lint `TUTORIAL_CARDS` with the same rules as `SWIPE_EVENTS` (tier-word ban, vocab, acronyms, all 3 age bands).

## Schema bumps
- **v5** (Task A): `ownedBuildings`, `coinsLifetimeEarned`, `coinsLifetimeSpent`.
- **v6** (Task C): `onboardingCompleted`, `onboardingStep`, `firstBuildingPurchasedAt?`.

## Out of scope (filed as follow-ups, not in this patch)
- Cloud saves / multi-device sync.
- Classroom leaderboards.
- Avatar shop and Fund Manager roguelike.
- Settings "Replay tutorial" entry (future ask).
- Swipe-card stat-delta rebalancing.
