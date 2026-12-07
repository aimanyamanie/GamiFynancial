# GamiFynancial v3 — Kingdom Upgrade Layer

A three-task arc that turned the swipe simulator into a meta-game loop:
**earn coins → buy buildings → unlock perks + passive income → onboard new
players smoothly**.

---

## Task A — Build foundation + Build screen (schema v4 → v5)

**Goal:** lay the data + UI scaffolding for buyable buildings, with zero
behavioral perks — purely appearance + foundation.

- **`src/services/coinAwards.ts`** — central `awardCoins(currentCoins, amount,
  source)` helper used by all 10 coin-award sites. Fires
  `coins.threshold.crossed` at 100 / 250 / 500 / 1000 / 2500. `CoinAwardSource`
  union covers every earn path including future `passive` + `building.refund`.
- **`src/data/kingdomBuildings.ts`** — 8 buildings × 3 tiers.
  `BuildingPerk` discriminated union (15 kinds). Helpers `getBuilding`,
  `nextPurchasableTier`, `collectActivePerks`. Costs strictly increase and
  unlock-levels are non-decreasing per building.
- **`src/lib/persistence.ts`** — v4 → v5 migration backfills
  `coinsLifetimeEarned` to current coins (lower bound); `coinsLifetimeSpent`
  starts at 0. `validateOwnedBuildings` drops unknown IDs and clamps tier to
  `1 | 2 | 3`.
- **`src/services/contentLinter.ts`** — extended to enforce tier monotonicity
  (cost strict-increasing, unlockLevel non-decreasing) + ban tier words + all
  3 age bands present in every authored building field.
- **`src/context/GameContext.tsx`** — `purchaseBuildingTier(buildingId)`, the
  single funnel-defining action. Re-checks affordability / level / max-tier
  server-side (stale UI cannot produce a free purchase). Fires
  `building.purchased` with `firstEverPurchase` flag.
- **`src/screens/BuildKingdomScreen.tsx`** — 8-building grid, per-card
  next-tier preview, "Build Tier N" CTA disabled when locked / unaffordable,
  "★ Maxed" badge at T3. `build.opened` telemetry on mount.
- **Coin Catcher gap persistence** — cadence block (`nextMiniGameDueAt`,
  rolled gap, etc.) is now persisted, closing follow-up #7.

---

## Task B — Perks, passive income, Mission pill

**Goal:** make each building tier *do something*. Passive coin income, perk
behaviors, and a UI surface for the next-build mission.

- **Perk execution** — `collectActivePerks(ownedBuildings)` merges all active
  perks across owned tiers. Stat-band buffs, XP / coin multipliers, "delay
  consequence by N turns", "faster Coin Catcher invites" (`fasterCoinCatcher`),
  and the Bank T2 per-Save-advisor drip are wired into the engine.
- **Passive income** — applied at the top of `startNextTurn`; emits
  `passive.income.ticked` with per-building breakdown and
  `coin.award { source: "passive", buildingIds }` for the toast.
- **MissionModal** — next-build mission pill on the dashboard. Shows the
  cheapest next-purchasable tier, its cost vs. current coins, and a one-tap
  jump to the Build screen.
- **Castle Wing T3** — display-only "Sage of the Realm" title chip on the
  dashboard avatar.

---

## Task C — Onboarding tutorial + polish (schema v5 → v6)

**Goal:** new players land in a guided 4-step flow that ends with their first
building bought and their first advisor in hand.

- **PlayerState additions** — `onboardingCompleted: boolean`,
  `onboardingStep: number`, `firstBuildingPurchasedAt?: number`. Schema bump
  v5 → v6; v5→v6 migration defaults `onboardingCompleted = true` for veterans
  (they skip the tutorial entirely).
- **`src/screens/TutorialScreen.tsx`** — state machine over
  `player.onboardingStep` with 4 subscreens: Welcome → First Swipe → First
  Build → First Advisor Pack → Goal recap.
- **2 tutorial swipe cards** — `tutorial-letter`, `tutorial-spare-coin`,
  authored × 3 age bands (Explorer / Builder / Analyst). Filtered out of
  `seenEventIds`, news scrolls, Coin Catcher cadence, and strategy scoring so
  the tutorial does not pollute the live cadence buffers.
- **Forced first pack** — `pickAdvisorForPack` returns `compound-carl` on the
  first call after the tutorial advisor step, so every player meets the same
  flagship advisor on day 1.
- **Starter grant** — if the player has fewer than 50 coins at the first-build
  step, the tutorial silently grants 50 (telemetry
  `onboarding.starter_grant`). `tutorialBuyMarketStall` is hard-idempotent.
- **`src/components/CoinAwardToast.tsx`** — global toast (fades ≤1.5s,
  reduced-motion 200ms) with a friendly source label
  (`Swipe reward` / `Quest reward` / `Passive income from <Building>` /
  `Duplicate advisor → coins` / `Royal starter gift`).
- **`coin.award` SFX** — short oscillator chime in `services/audio.ts`
  (≤300ms, capped by `MAX_SFX_DURATION_MS`).
- **Magnus idle tip** — after 5s of dashboard idleness on the first post-
  tutorial dashboard view, Magnus surfaces a single nudge toward the
  pulsing Build button.
- **Dashboard nav rebalance** — three primary equal-weight buttons:
  **Play · Build · Quests**. Build pulses while
  `Object.keys(ownedBuildings).length === 0`. Wardrobe + Advisors demoted to a
  smaller secondary row.
- **Telemetry** — `onboarding.step`, `onboarding.starter_grant`,
  `onboarding.completed`, `coin.award` event names added to the shim.
- **Content linter** — `TUTORIAL_CARDS` are now lint-covered (3 age bands +
  no tier words).

---

## Architect findings addressed during the arc

- `tutorialBuyMarketStall` is hard-idempotent (re-entry from a refresh cannot
  double-grant the stall).
- `purchaseBuildingTier` writes `firstBuildingPurchasedAt = Date.now()` on the
  first ever purchase across the save.
- `startNextTurn` emits `emitCoinAward({ source: "passive", buildingIds })`
  every turn passive income ticks (including the zero case so the cadence is
  visible end-to-end).
