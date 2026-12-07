/**
 * Task #17 + Task #31 — Global host for `KingdomUpgradeReveal`.
 *
 * Subscribes to `state.lastBuildingPurchase` and renders the shared
 * celebration overlay no matter which screen triggered the purchase. By
 * mounting this once at the App shell level, every entry point that calls
 * `purchaseBuildingTier` (Build Kingdom grid card, building detail modal,
 * and any future tutorial-driven or dashboard quick-build shortcut) gets
 * the same coin-deduction flourish — without each surface having to wire
 * its own reveal state.
 *
 * `seq` on the transient bumps per purchase so a repeat upgrade with
 * identical building/tier still re-mounts the overlay (React keys on
 * `seq` to force a fresh animation cycle).
 *
 * Task #31 — resolves the per-tier preview copy for the player's active
 * age band and passes it down so the reveal can show "what this just
 * bought me" without needing to import the buildings catalog itself. Also
 * forwards the `firstEver` flag so the first-ever build plays the
 * extended variant.
 *
 * The reveal itself already respects `prefersReducedMotion` and the ≤2.0s
 * design-rule cap, so this host only handles the "is anything pending?" /
 * "clear on close" plumbing + content resolution.
 */
import { useGame } from "../context/GameContext";
import { KINGDOM_BUILDINGS } from "../data/kingdomBuildings";
import { KingdomUpgradeReveal } from "./KingdomUpgradeReveal";
import { KingdomCompleteReveal } from "./KingdomCompleteReveal";

export function KingdomUpgradeRevealHost() {
  const {
    state,
    dismissBuildingPurchaseReveal,
    dismissKingdomCompleteReveal,
  } = useGame();
  const pending = state.lastBuildingPurchase;
  const kingdomPending = state.kingdomCompletePending;
  // Task #34 — chain ordering: the per-building reveal always plays first
  // (so the player sees the building they just bought land), then on its
  // dismiss the host re-renders and the kingdom-completion overlay takes
  // its place. While `lastBuildingPurchase` is set we render only the
  // per-building reveal; once it clears we fall through to the kingdom
  // overlay if one is pending.
  if (!pending) {
    if (!kingdomPending) return null;
    return (
      <KingdomCompleteReveal
        key={kingdomPending.seq}
        turn={kingdomPending.turn}
        coinsLifetimeSpent={kingdomPending.coinsLifetimeSpent}
        onClose={dismissKingdomCompleteReveal}
      />
    );
  }
  const building = KINGDOM_BUILDINGS.find((b) => b.id === pending.buildingId);
  if (!building) {
    // Defensive: an unknown building id (e.g. stale save) shouldn't keep
    // the transient stuck. Clear it on next tick so subsequent purchases
    // can still trigger the reveal.
    dismissBuildingPurchaseReveal();
    return null;
  }
  const tierDef = building.tiers[pending.tier - 1];
  // `ageBand` is null until onboarding finishes; default to the middle
  // band so the reveal still has authored copy if a purchase somehow fires
  // pre-onboarding (e.g. future tutorial-shortcut path).
  const ageBand = state.player.ageBand ?? "14-17";
  // Defensive — a stale `tier` from a future save format shouldn't crash
  // the host. Fall back to the building description for that band if the
  // tier preview is somehow missing.
  const tierPreview =
    tierDef?.preview[ageBand] ?? building.description[ageBand] ?? "";
  // By the time the reveal mounts the purchase has already settled, so
  // `state.player.coins` is the post-purchase balance. Reconstruct the
  // pre-purchase balance by adding the cost back — that's what the
  // wallet pill ticks down FROM.
  const coinsBefore = state.player.coins + pending.cost;
  return (
    <KingdomUpgradeReveal
      key={pending.seq}
      buildingId={building.id}
      emoji={building.emoji}
      buildingName={building.name}
      tier={pending.tier}
      cost={pending.cost}
      coinsBefore={coinsBefore}
      tierPreview={tierPreview}
      firstEver={pending.firstEver}
      onClose={dismissBuildingPurchaseReveal}
    />
  );
}
