/**
 * v3 — Build Kingdom screen (Kingdom Upgrade Layer).
 *
 * Browses the 8-building roster and lets the player spend coins to purchase
 * the *next* tier of any building they've unlocked. The screen is purposely
 * single-page: every building is visible at once with a single "Build" CTA
 * per card so the funnel from open → first build stays as short as possible.
 *
 * Tier model:
 *   • Tier 0 (no entry in `ownedBuildings`): "Build Tier 1" CTA available
 *     when level + coins gate is satisfied.
 *   • Tier 1 / 2 owned: "Upgrade to Tier N+1" CTA gated likewise.
 *   • Tier 3 owned: "MAX" badge — no CTA.
 *
 * Task #12 — Each card surfaces a small "ℹ️ Details" affordance that opens
 * a building-detail modal. The modal hosts the "Why this matters" strategy
 * tip (kept off the grid card to keep cards scannable per the task plan)
 * and the full 3-tier ladder so players can see the whole path at once.
 *
 * Lint guarantees (see contentLinter.ts): every authored string here pulls
 * from `KINGDOM_BUILDINGS` which is age-band-complete, tier-monotonic, and
 * (when present) carries an age-banded strategyTip.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useGame } from "../context/GameContext";
import {
  KINGDOM_BUILDINGS,
  nextPurchasableTier,
  type BuildingDef,
  type BuildingId,
  type BuildingTier,
} from "../data/kingdomBuildings";
import { BuildingSvg } from "../components/buildingShapes";
import { KingdomSovereignBadge } from "../components/KingdomSovereignBadge";
import type { AgeBand } from "../data/avatars";
import { track as trackTelemetry } from "../services/telemetry";
import { prefersReducedMotion } from "../services/userPreferences";
import {
  PRESTIGE_PERKS,
  nextPrestigePerk,
  type PrestigePerkId,
} from "../data/prestigePerks";

export function BuildKingdomScreen() {
  const { state, navigateTo, purchaseBuildingTier, beginNewReign } = useGame();
  const player = state.player;
  const ageBand = player.ageBand ?? "14-17";
  const [detailBuildingId, setDetailBuildingId] = useState<BuildingId | null>(null);
  // Task #38 — confirmation modal for "Begin a new reign". Two-step so a
  // misclick can't nuke a kingdom; the CTA itself only renders once
  // `kingdomCompleteCelebrated` is true so it's never visible mid-run.
  const [prestigeConfirmOpen, setPrestigeConfirmOpen] = useState(false);
  // Task #17 — the post-purchase KingdomUpgradeReveal is now rendered by a
  // global host mounted in App.tsx, which subscribes to
  // `state.lastBuildingPurchase`. This screen used to keep its own `reveal`
  // state; that was removed so the celebration fires from a single source
  // regardless of which surface triggered the purchase (and so a future
  // dashboard quick-build / tutorial-driven build gets the same flourish
  // for free).
  // Task #16 — short post-tap lockout so a rapid double-tap on Build can't
  // chain two purchases (e.g. T1 then T2 when both are affordable). The
  // engine already re-checks affordability so a real double-spend is
  // impossible, but a fast tap-storm can still advance two tiers in one
  // burst, which players don't expect. We disable both the grid CTA and
  // the modal CTA for ~600ms after any successful tap. A ref tracks the
  // lock so the guard inside `runPurchase` is synchronous (state updates
  // are async and a second tap on the same frame would slip through).
  const PURCHASE_LOCKOUT_MS = 600;
  const purchaseLockRef = useRef(false);
  const [purchaseLocked, setPurchaseLocked] = useState(false);
  const lockoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (lockoutTimerRef.current !== null) {
        clearTimeout(lockoutTimerRef.current);
      }
    };
  }, []);
  const runPurchase = useCallback((fn: () => void) => {
    if (purchaseLockRef.current) return;
    purchaseLockRef.current = true;
    setPurchaseLocked(true);
    fn();
    if (lockoutTimerRef.current !== null) {
      clearTimeout(lockoutTimerRef.current);
    }
    lockoutTimerRef.current = setTimeout(() => {
      purchaseLockRef.current = false;
      setPurchaseLocked(false);
      lockoutTimerRef.current = null;
    }, PURCHASE_LOCKOUT_MS);
  }, []);

  // Fire `build.opened` once per mount so we can measure the open → purchase
  // funnel. (Re-entry counts as a new open.)
  useEffect(() => {
    trackTelemetry("build.opened", {
      coins: player.coins,
      ownedBuildingsCount: Object.keys(player.ownedBuildings).length,
      source: "dashboard",
    });
    // Intentionally empty deps — fire only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const detailBuilding =
    detailBuildingId !== null
      ? (KINGDOM_BUILDINGS.find((b) => b.id === detailBuildingId) ?? null)
      : null;
  const detailOwnedTier =
    detailBuilding !== null
      ? ((player.ownedBuildings[detailBuilding.id] ?? 0) as 0 | 1 | 2 | 3)
      : 0;

  const openDetail = (id: BuildingId) => {
    const ownedTier = (player.ownedBuildings[id] ?? 0) as 0 | 1 | 2 | 3;
    trackTelemetry("build.detail_opened", { buildingId: id, ownedTier });
    setDetailBuildingId(id);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950">
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 py-3 sticky top-0 z-10 pt-safe">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button
            onClick={() => navigateTo("dashboard")}
            className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-bold active:opacity-80"
          >
            ← Back
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-white font-black text-sm">Build &amp; Earn</div>
            <div className="text-purple-300 text-[11px]">
              Spend coins to expand your realm
            </div>
          </div>
          {player.prestigeCount > 0 ? (
            <div
              className="px-2 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-300/40 text-fuchsia-100 text-[11px] font-black shrink-0"
              aria-label={`Reigns completed: ${player.prestigeCount}`}
              title="Reigns completed"
            >
              ♛ ×{player.prestigeCount}
            </div>
          ) : null}
          <div
            className="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100 text-xs font-black shrink-0"
            aria-label={`Coins available: ${player.coins}`}
          >
            🪙 {player.coins}
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-3 pb-safe">
        {/* Task #37 — persistent Sovereign banner. Renders only when the
            player has already crossed the all-T3 cap; null otherwise. */}
        <KingdomSovereignBadge variant="banner" />
        <div className="rounded-xl bg-amber-500/10 border border-amber-300/30 p-3 text-amber-100 text-[11px] leading-relaxed">
          Each building unlocks at a higher level, costs more coins, and gives
          your kingdom a small, lasting boost. Tap ℹ️ on any card to see the
          full plan. Tier 3 is the cap — no pay-to-win, no random rolls.
        </div>

        <div className="space-y-2.5">
          {KINGDOM_BUILDINGS.map((b) => {
            const ownedTier = (player.ownedBuildings[b.id] ?? 0) as 0 | 1 | 2 | 3;
            const nextTier = nextPurchasableTier(b.id, ownedTier);
            const maxed = nextTier === null;
            const tierDef = nextTier !== null ? b.tiers[nextTier - 1] : null;
            const levelOk =
              tierDef === null ? true : player.level >= tierDef.unlockLevel;
            const coinsOk =
              tierDef === null ? true : player.coins >= tierDef.cost;
            const canBuy = !maxed && levelOk && coinsOk;

            return (
              <div
                key={b.id}
                className="rounded-2xl bg-white/8 border border-white/15 p-3.5"
              >
                <button
                  type="button"
                  onClick={() => openDetail(b.id)}
                  aria-label={`Show details for ${b.name}`}
                  className="w-full text-left flex items-start gap-3 mb-2 active:opacity-80"
                >
                  <span
                    className="shrink-0 w-14 h-14 rounded-lg bg-black/30 border border-white/10 flex items-end justify-center pb-1"
                    aria-hidden
                  >
                    <BuildingSvg id={b.id} tier={ownedTier} size={52} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <div className="text-white text-sm font-black truncate">
                        {b.name}
                      </div>
                      {ownedTier > 0 ? (
                        <div className="text-[9px] uppercase tracking-wider font-black text-emerald-200 bg-emerald-500/20 border border-emerald-300/30 rounded-full px-1.5 py-0.5">
                          Owned T{ownedTier}/3
                        </div>
                      ) : (
                        <div className="text-[9px] uppercase tracking-wider font-black text-purple-300 bg-black/20 rounded-full px-1.5 py-0.5">
                          Not built
                        </div>
                      )}
                    </div>
                    <p className="text-purple-100 text-[11px] leading-snug mt-0.5">
                      {b.description[ageBand]}
                    </p>
                  </div>
                  <span
                    aria-hidden
                    className="shrink-0 w-8 h-8 rounded-full bg-white/10 border border-white/15 text-white text-xs font-bold flex items-center justify-center"
                  >
                    ℹ️
                  </span>
                </button>

                {maxed ? (
                  <div className="rounded-lg bg-emerald-500/15 border border-emerald-300/30 px-3 py-2 text-center">
                    <span className="text-emerald-100 text-xs font-black tracking-wider uppercase">
                      ★ Maxed out
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg bg-black/25 border border-white/10 px-3 py-2 mb-2">
                      <div className="text-[9px] uppercase tracking-wider font-bold text-purple-300 mb-1.5">
                        Next: Tier {nextTier}
                      </div>
                      <div className="flex items-stretch gap-2">
                        <TierSilhouette
                          buildingId={b.id}
                          tier={ownedTier}
                          label={ownedTier === 0 ? "Empty" : `T${ownedTier}`}
                          tone="current"
                          dimmed={!canBuy}
                        />
                        <div
                          className="shrink-0 self-center text-purple-200/80 text-base leading-none"
                          aria-hidden
                        >
                          →
                        </div>
                        <TierSilhouette
                          buildingId={b.id}
                          tier={nextTier as BuildingTier}
                          label={`T${nextTier}`}
                          tone="next"
                          dimmed={!canBuy}
                        />
                        <p className="text-white text-[11px] leading-snug flex-1 self-center">
                          {tierDef!.preview[ageBand]}
                        </p>
                      </div>
                    </div>
                    <PurchaseButton
                      buildingId={b.id}
                      tier={nextTier!}
                      cost={tierDef!.cost}
                      unlockLevel={tierDef!.unlockLevel}
                      canBuy={canBuy && !purchaseLocked}
                      levelOk={levelOk}
                      coinsOk={coinsOk}
                      playerLevel={player.level}
                      onBuy={() => {
                        runPurchase(() => {
                          purchaseBuildingTier(b.id, "card");
                        });
                      }}
                    />
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Task #38 — New Game+ / Prestige reset. The CTA only renders once
            the player has already triggered the kingdom-completion
            celebration, so it can never be tapped mid-run. We list the
            already-earned perks (cumulative) and preview the next perk
            that the reset itself will grant. Two-step confirmation lives
            in a modal below. */}
        {player.kingdomCompleteCelebrated ? (
          <PrestigeCTA
            prestigeCount={player.prestigeCount}
            earnedPerkIds={player.prestigePerks as PrestigePerkId[]}
            onOpen={() => setPrestigeConfirmOpen(true)}
          />
        ) : null}
      </div>

      {prestigeConfirmOpen ? (
        <PrestigeConfirmModal
          prestigeCount={player.prestigeCount}
          onCancel={() => setPrestigeConfirmOpen(false)}
          onConfirm={() => {
            setPrestigeConfirmOpen(false);
            beginNewReign();
          }}
        />
      ) : null}

      {detailBuilding ? (
        <BuildingDetailModal
          building={detailBuilding}
          ageBand={ageBand}
          ownedTier={detailOwnedTier}
          playerLevel={player.level}
          playerCoins={player.coins}
          purchaseLocked={purchaseLocked}
          onBuy={() => {
            runPurchase(() => {
              purchaseBuildingTier(detailBuilding.id, "detail_modal");
              setDetailBuildingId(null);
            });
          }}
          onClose={() => setDetailBuildingId(null)}
        />
      ) : null}
    </div>
  );
}

interface TierSilhouetteProps {
  buildingId: BuildingId;
  /** 0 renders a faded "empty plot" ghost; 1/2/3 render that tier. */
  tier: BuildingTier | 0;
  label: string;
  tone: "current" | "next";
  /**
   * Locked/unaffordable cards still show the next-tier preview but dim it
   * so the card reads as "you can see it, you just can't build it yet".
   * Per the task: "Locked/unaffordable cards still read as locked (greyed)
   * but show the next-tier preview".
   */
  dimmed?: boolean;
}

/**
 * Small framed silhouette used in the side-by-side current → next preview
 * inside each card's "Next: Tier N" panel. Renders the same SVG used by
 * `KingdomScene` so the upgrade feels tangible before the player buys.
 *
 * Purely visual, no animation — reduced-motion safe by construction and
 * trivially obeys the ≤2.0s reveal cap.
 */
function TierSilhouette({
  buildingId,
  tier,
  label,
  tone,
  dimmed,
}: TierSilhouetteProps) {
  // Next-tier silhouette gets a subtle amber frame to signal "the prize";
  // current gets a neutral frame. When dimmed (locked/unaffordable), both
  // drop opacity so the entire card reads as not-yet-available.
  const frame =
    tone === "next"
      ? "bg-amber-500/10 border-amber-300/30"
      : "bg-black/30 border-white/10";
  const labelTone =
    tone === "next" ? "text-amber-200" : "text-purple-300";
  return (
    <div
      className={`shrink-0 flex flex-col items-center gap-0.5 ${
        dimmed ? "opacity-60" : ""
      }`}
    >
      <span
        className={`w-11 h-11 rounded-md border ${frame} flex items-end justify-center pb-0.5`}
        aria-hidden
      >
        <BuildingSvg id={buildingId} tier={tier} size={40} />
      </span>
      <span
        className={`text-[8px] uppercase tracking-wider font-black ${labelTone}`}
      >
        {label}
      </span>
    </div>
  );
}

interface PurchaseButtonProps {
  buildingId: BuildingId;
  tier: number;
  cost: number;
  unlockLevel: number;
  canBuy: boolean;
  levelOk: boolean;
  coinsOk: boolean;
  playerLevel: number;
  onBuy: () => void;
}

function PurchaseButton({
  tier,
  cost,
  unlockLevel,
  canBuy,
  levelOk,
  coinsOk,
  playerLevel,
  onBuy,
}: PurchaseButtonProps) {
  const label = !levelOk
    ? `Locked — needs Level ${unlockLevel} (you're ${playerLevel})`
    : !coinsOk
      ? `Need ${cost} 🪙`
      : `Build Tier ${tier} — ${cost} 🪙`;

  return (
    <button
      onClick={onBuy}
      disabled={!canBuy}
      className={`w-full rounded-lg px-3 py-2.5 text-sm font-black tracking-wide transition-colors min-touch ${
        canBuy
          ? "bg-emerald-500 text-white active:bg-emerald-600"
          : "bg-white/10 text-purple-300 border border-white/10 cursor-not-allowed"
      }`}
    >
      {label}
    </button>
  );
}

interface BuildingDetailModalProps {
  building: BuildingDef;
  ageBand: AgeBand;
  ownedTier: 0 | 1 | 2 | 3;
  playerLevel: number;
  playerCoins: number;
  /** Task #16 — disable the CTA while a purchase lockout is active. */
  purchaseLocked: boolean;
  onBuy: () => void;
  onClose: () => void;
}

/**
 * Task #12 — Building detail modal. Hosts the "Why this matters" strategy
 * tip and the full 3-tier ladder so players can plan a purchase path before
 * committing coins. Backdrop click + Escape key both dismiss; modal body
 * stops propagation so taps inside don't close it.
 *
 * Task #14 — A Build/Upgrade CTA for the next purchasable tier is pinned to
 * the bottom of the modal so the inspect → purchase loop is a single tap.
 * Gating mirrors the grid card (level + affordability + max-tier); on a
 * successful purchase the parent closes the modal. Maxed buildings show a
 * ★ Maxed banner in place of the CTA.
 */
function BuildingDetailModal({
  building,
  ageBand,
  ownedTier,
  playerLevel,
  playerCoins,
  purchaseLocked,
  onBuy,
  onClose,
}: BuildingDetailModalProps) {
  const nextTier = nextPurchasableTier(building.id, ownedTier);
  const maxed = nextTier === null;
  const nextTierDef = nextTier !== null ? building.tiers[nextTier - 1] : null;
  const levelOk =
    nextTierDef === null ? true : playerLevel >= nextTierDef.unlockLevel;
  const coinsOk =
    nextTierDef === null ? true : playerCoins >= nextTierDef.cost;
  const canBuy = !maxed && levelOk && coinsOk && !purchaseLocked;
  const ctaLabel = maxed
    ? ""
    : !levelOk
      ? `Locked — needs Level ${nextTierDef!.unlockLevel} (you're ${playerLevel})`
      : !coinsOk
        ? `Need ${nextTierDef!.cost} 🪙`
        : `${ownedTier === 0 ? "Build" : "Upgrade to"} Tier ${nextTier} — ${nextTierDef!.cost} 🪙`;
  const reducedMotion = prefersReducedMotion();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${building.name} details`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={
          reducedMotion
            ? undefined
            : { animation: "build-detail-rise 220ms cubic-bezier(0.16,1,0.3,1)" }
        }
        className="w-full max-w-md bg-gradient-to-br from-indigo-900 to-purple-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/15 max-h-[85vh] overflow-y-auto flex flex-col"
      >
        <div className="sticky top-0 bg-black/40 backdrop-blur-sm px-4 py-3 border-b border-white/10 flex items-center gap-3 z-10">
          <span className="text-3xl shrink-0 leading-none" aria-hidden>
            {building.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-white font-black text-base truncate">
              {building.name}
            </div>
            <div className="text-purple-300 text-[11px]">
              {ownedTier > 0
                ? `Owned: Tier ${ownedTier} of 3`
                : "Not built yet"}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="shrink-0 w-8 h-8 rounded-full bg-white/10 border border-white/15 text-white text-sm font-bold active:opacity-80 flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-purple-100 text-xs leading-relaxed">
            {building.description[ageBand]}
          </p>

          {building.strategyTip ? (
            <div className="rounded-xl bg-amber-500/15 border border-amber-300/30 p-3 flex items-start gap-2">
              <span className="text-lg leading-none shrink-0" aria-hidden>
                💡
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase tracking-wider font-bold text-amber-200/90 mb-0.5">
                  Why this matters
                </div>
                <p className="text-amber-50 text-xs leading-snug">
                  {building.strategyTip[ageBand]}
                </p>
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider font-bold text-purple-300 px-1">
              Tier ladder
            </div>
            {building.tiers.map((tier, idx) => {
              const tierNum = (idx + 1) as 1 | 2 | 3;
              const isOwned = tierNum <= ownedTier;
              const isNext = tierNum === ownedTier + 1;
              return (
                <div
                  key={tierNum}
                  className={`rounded-lg p-2.5 border ${
                    isOwned
                      ? "bg-emerald-500/10 border-emerald-300/30"
                      : isNext
                        ? "bg-white/10 border-white/25"
                        : "bg-black/25 border-white/10"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {/* Task #39 — illustrated silhouette of this tier so
                        players see the full upgrade arc at a glance. Owned
                        tiers render at full opacity (built); future tiers
                        are dimmed slightly to read as preview. */}
                    <span
                      className={`shrink-0 w-12 h-12 rounded-md border flex items-end justify-center pb-0.5 ${
                        isOwned
                          ? "bg-emerald-500/10 border-emerald-300/30"
                          : isNext
                            ? "bg-amber-500/10 border-amber-300/30"
                            : "bg-black/30 border-white/10"
                      } ${isOwned ? "" : "opacity-70"}`}
                      aria-hidden
                    >
                      <BuildingSvg
                        id={building.id}
                        tier={tierNum}
                        size={44}
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <div className="text-white text-xs font-black">
                          Tier {tierNum}
                          {isOwned ? " ✓" : isNext ? " · Next" : ""}
                        </div>
                        <div className="text-purple-200 text-[10px] font-bold tabular-nums">
                          Lvl {tier.unlockLevel} · {tier.cost} 🪙
                        </div>
                      </div>
                      <p className="text-purple-100 text-[11px] leading-snug">
                        {tier.preview[ageBand]}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sticky bottom-0 bg-black/50 backdrop-blur-sm border-t border-white/10 px-4 py-3 pb-safe">
          {maxed ? (
            <div className="rounded-lg bg-emerald-500/15 border border-emerald-300/30 px-3 py-2.5 text-center">
              <span className="text-emerald-100 text-xs font-black tracking-wider uppercase">
                ★ Maxed out
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onBuy}
              disabled={!canBuy}
              className={`w-full rounded-lg px-3 py-2.5 text-sm font-black tracking-wide transition-colors min-touch ${
                canBuy
                  ? "bg-emerald-500 text-white active:bg-emerald-600"
                  : "bg-white/10 text-purple-300 border border-white/10 cursor-not-allowed"
              }`}
            >
              {ctaLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface PrestigeCTAProps {
  prestigeCount: number;
  earnedPerkIds: readonly PrestigePerkId[];
  onOpen: () => void;
}

/**
 * Task #38 — New Game+ entry point. Renders the cumulative earned perks
 * and a preview of the next perk the reset will grant, then a single CTA
 * that opens the confirmation modal. Visually distinct from the building
 * cards (fuchsia/violet) so it never reads as "another thing to build".
 */
function PrestigeCTA({ prestigeCount, earnedPerkIds, onOpen }: PrestigeCTAProps) {
  const next = nextPrestigePerk(prestigeCount);
  return (
    <div className="rounded-2xl bg-gradient-to-br from-fuchsia-600/20 to-violet-600/20 border border-fuchsia-300/30 p-4 space-y-3">
      <div className="flex items-start gap-3">
        <span className="text-3xl leading-none shrink-0" aria-hidden>
          ♛
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-white font-black text-sm">Begin a new reign</div>
          <p className="text-fuchsia-100 text-[11px] leading-snug mt-0.5">
            Your kingdom is at its peak. Reset the realm to earn a permanent
            blessing that carries into every future reign.
          </p>
        </div>
      </div>

      {earnedPerkIds.length > 0 ? (
        <div className="rounded-lg bg-black/25 border border-white/10 px-3 py-2">
          <div className="text-[9px] uppercase tracking-wider font-bold text-fuchsia-300 mb-1.5">
            Already earned
          </div>
          <ul className="space-y-1">
            {earnedPerkIds.map((id, i) => {
              const def = PRESTIGE_PERKS[id];
              if (!def) return null;
              return (
                <li
                  key={`${id}-${i}`}
                  className="flex items-start gap-2 text-fuchsia-50 text-[11px] leading-snug"
                >
                  <span aria-hidden>{def.emoji}</span>
                  <span>
                    <span className="font-black">{def.name}</span> — {def.summary}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className="rounded-lg bg-amber-500/15 border border-amber-300/40 px-3 py-2">
        <div className="text-[9px] uppercase tracking-wider font-bold text-amber-200 mb-1">
          Next reset grants
        </div>
        <div className="flex items-start gap-2 text-amber-50 text-[11px] leading-snug">
          <span className="text-base leading-none" aria-hidden>
            {next.emoji}
          </span>
          <span>
            <span className="font-black">{next.name}</span> — {next.summary}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="w-full rounded-lg px-3 py-2.5 text-sm font-black tracking-wide bg-fuchsia-500 text-white active:bg-fuchsia-600 min-touch"
      >
        ♛ Begin a new reign
      </button>
    </div>
  );
}

interface PrestigeConfirmModalProps {
  prestigeCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Task #38 — Two-step confirmation for the prestige reset. Lists what will
 * be wiped vs preserved so the player understands the trade before tapping
 * the destructive CTA. Backdrop + Escape both cancel.
 */
function PrestigeConfirmModal({
  prestigeCount,
  onCancel,
  onConfirm,
}: PrestigeConfirmModalProps) {
  const next = nextPrestigePerk(prestigeCount);
  const reducedMotion = prefersReducedMotion();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm beginning a new reign"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={
          reducedMotion
            ? undefined
            : { animation: "build-detail-rise 220ms cubic-bezier(0.16,1,0.3,1)" }
        }
        className="w-full max-w-md bg-gradient-to-br from-fuchsia-900 to-violet-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/15 p-4 space-y-3"
      >
        <div className="flex items-center gap-3">
          <span className="text-3xl leading-none" aria-hidden>
            ♛
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-white font-black text-base">
              Begin a new reign?
            </div>
            <div className="text-fuchsia-200 text-[11px]">
              This cannot be undone.
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-rose-500/15 border border-rose-300/30 px-3 py-2">
          <div className="text-[9px] uppercase tracking-wider font-bold text-rose-200 mb-1">
            Will be reset
          </div>
          <ul className="text-rose-50 text-[11px] leading-snug list-disc pl-4 space-y-0.5">
            <li>Every building you've built</li>
            <li>Your coin balance</li>
          </ul>
        </div>

        <div className="rounded-lg bg-emerald-500/15 border border-emerald-300/30 px-3 py-2">
          <div className="text-[9px] uppercase tracking-wider font-bold text-emerald-200 mb-1">
            You'll keep
          </div>
          <ul className="text-emerald-50 text-[11px] leading-snug list-disc pl-4 space-y-0.5">
            <li>XP, level, Council Cards, and cosmetics</li>
            <li>Story progress and defeated bosses</li>
            <li>Your ★ Kingdom Sovereign record</li>
          </ul>
        </div>

        <div className="rounded-lg bg-amber-500/15 border border-amber-300/40 px-3 py-2">
          <div className="text-[9px] uppercase tracking-wider font-bold text-amber-200 mb-1">
            Permanent reward
          </div>
          <div className="flex items-start gap-2 text-amber-50 text-[11px] leading-snug">
            <span className="text-base leading-none" aria-hidden>
              {next.emoji}
            </span>
            <span>
              <span className="font-black">{next.name}</span> — {next.summary}
            </span>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg px-3 py-2.5 text-sm font-black bg-white/10 text-white border border-white/15 active:opacity-80 min-touch"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-lg px-3 py-2.5 text-sm font-black bg-fuchsia-500 text-white active:bg-fuchsia-600 min-touch"
          >
            ♛ Confirm reset
          </button>
        </div>
      </div>
    </div>
  );
}
