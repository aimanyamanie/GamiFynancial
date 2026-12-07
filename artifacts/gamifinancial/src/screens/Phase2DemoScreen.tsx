import { useState } from "react";
import { KingdomScene } from "../components/KingdomScene";
import { KingdomUpgradeReveal } from "../components/KingdomUpgradeReveal";
import { KingdomCompleteReveal } from "../components/KingdomCompleteReveal";
import { LedgerPanel } from "../components/LedgerPanel";
import { MuteToggle } from "../components/MuteToggle";
import { INITIAL_STATS, STAT_META, STAT_ORDER } from "../data/kingdomStats";
import type { KingdomStats, StatKey } from "../data/kingdomStats";
import {
  KINGDOM_BUILDINGS,
  type BuildingId,
  type BuildingTier,
} from "../data/kingdomBuildings";
import type { AgeBand } from "../data/avatars";
import { playSfx } from "../services/audio";
import { lightHaptic } from "../services/userPreferences";

/**
 * Phase 2 demo — a slider per stat so the developer can step thresholds
 * and see each visual trigger fire (with hysteresis). Bypasses GameContext
 * so saved games stay untouched.
 *
 * Task #31 — adds:
 *   • An "Owned buildings" panel that toggles each building's tier on the
 *     scene so the build-up visual can be tuned without burning coins.
 *   • A "Reveal" picker that fires `KingdomUpgradeReveal` for any
 *     building × tier × first-ever × age-band combo so design can
 *     iterate on the cinematic moment in isolation.
 */
const AGE_BANDS: readonly AgeBand[] = ["10-13", "14-17", "18-20"];

interface RevealConfig {
  buildingId: BuildingId;
  tier: BuildingTier;
  firstEver: boolean;
  ageBand: AgeBand;
}

export function Phase2DemoScreen() {
  const [stats, setStats] = useState<KingdomStats>({ ...INITIAL_STATS });
  const [owned, setOwned] = useState<Partial<Record<BuildingId, BuildingTier>>>({});
  const [pickerBuilding, setPickerBuilding] = useState<BuildingId>("marketStall");
  const [pickerTier, setPickerTier] = useState<BuildingTier>(1);
  const [pickerFirstEver, setPickerFirstEver] = useState(false);
  const [pickerBand, setPickerBand] = useState<AgeBand>("14-17");
  const [reveal, setReveal] = useState<RevealConfig | null>(null);
  // Task #34 — standalone preview of the kingdom-completion overlay. Bumps
  // a key per click so design can re-fire the celebration without reloading
  // the screen.
  const [kingdomCompleteSeq, setKingdomCompleteSeq] = useState<number>(0);

  const update = (k: StatKey, v: number) => {
    setStats((s) => ({ ...s, [k]: v }));
  };

  const cycleOwnedTier = (id: BuildingId) => {
    setOwned((o) => {
      const cur = o[id] ?? 0;
      const next = ((cur + 1) % 4) as 0 | BuildingTier;
      const copy = { ...o };
      if (next === 0) delete copy[id];
      else copy[id] = next as BuildingTier;
      return copy;
    });
  };

  const fireReveal = () => {
    setReveal({
      buildingId: pickerBuilding,
      tier: pickerTier,
      firstEver: pickerFirstEver,
      ageBand: pickerBand,
    });
  };

  const revealBuilding = reveal
    ? KINGDOM_BUILDINGS.find((b) => b.id === reveal.buildingId) ?? null
    : null;
  const revealTierDef = revealBuilding && reveal ? revealBuilding.tiers[reveal.tier - 1] : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 p-4">
      <div className="max-w-md mx-auto space-y-4">
        <header className="flex items-center justify-between">
          <div>
            <div className="text-purple-300 text-[11px] font-bold uppercase tracking-wider">
              Phase 2 Demo
            </div>
            <h1 className="text-white text-xl font-black">Visceral Kingdom</h1>
          </div>
          <MuteToggle />
        </header>

        <KingdomScene stats={stats} variant="tall" ownedBuildings={owned} />

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => { playSfx("coin"); lightHaptic(); }}
            className="px-3 py-2 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-100 text-xs font-bold active:bg-amber-400/30"
          >
            🪙 Test coin
          </button>
          <button
            onClick={() => { playSfx("thud"); lightHaptic(); }}
            className="px-3 py-2 rounded-lg bg-rose-400/20 border border-rose-400/40 text-rose-100 text-xs font-bold active:bg-rose-400/30"
          >
            💥 Test thud
          </button>
          <button
            onClick={() => { playSfx("chime"); lightHaptic(); }}
            className="px-3 py-2 rounded-lg bg-cyan-400/20 border border-cyan-400/40 text-cyan-100 text-xs font-bold active:bg-cyan-400/30"
          >
            🔔 Test chime
          </button>
          <button
            onClick={() => { setStats({ ...INITIAL_STATS }); setOwned({}); }}
            className="px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-bold active:bg-white/20"
          >
            ↻ Reset
          </button>
        </div>

        {/* Task #31 — Owned buildings panel. Tap a building to cycle its
            tier through 0 → 1 → 2 → 3 → 0 on the scene above. Lets design
            see how a fully-built kingdom looks without grinding coins. */}
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 space-y-3">
          <div className="text-amber-200 text-xs font-bold uppercase tracking-wider">
            Owned buildings (tap to cycle tier)
          </div>
          <div className="grid grid-cols-4 gap-2">
            {KINGDOM_BUILDINGS.map((b) => {
              const t = owned[b.id] ?? 0;
              return (
                <button
                  key={b.id}
                  onClick={() => cycleOwnedTier(b.id)}
                  className={`flex flex-col items-center gap-0.5 rounded-lg border p-2 text-[10px] active:scale-95 transition-transform ${
                    t === 0
                      ? "border-white/10 bg-white/5 text-white/50"
                      : t === 3
                        ? "border-amber-300/60 bg-amber-400/20 text-amber-100"
                        : "border-amber-400/30 bg-amber-400/10 text-amber-100"
                  }`}
                  aria-label={`${b.name} tier ${t}`}
                >
                  <span className="text-xl leading-none">{b.emoji}</span>
                  <span className="font-bold leading-tight text-center">{b.name}</span>
                  <span className="font-mono">{t === 0 ? "—" : `T${t}`}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Task #31 — Reveal picker. Fires KingdomUpgradeReveal standalone
            for any building × tier × first-ever × age-band combo. */}
        <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 space-y-3">
          <div className="text-cyan-200 text-xs font-bold uppercase tracking-wider">
            Upgrade reveal picker
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="flex flex-col gap-1">
              <span className="text-white/70 font-bold uppercase text-[10px]">Building</span>
              <select
                value={pickerBuilding}
                onChange={(e) => setPickerBuilding(e.target.value as BuildingId)}
                className="rounded bg-white/10 border border-white/15 text-white px-2 py-1"
              >
                {KINGDOM_BUILDINGS.map((b) => (
                  <option key={b.id} value={b.id}>{b.emoji} {b.name}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-white/70 font-bold uppercase text-[10px]">Tier</span>
              <select
                value={pickerTier}
                onChange={(e) => setPickerTier(Number(e.target.value) as BuildingTier)}
                className="rounded bg-white/10 border border-white/15 text-white px-2 py-1"
              >
                <option value={1}>Tier 1</option>
                <option value={2}>Tier 2</option>
                {/* Task #33 — Tier 3 fires the maxed milestone variant
                    (gold ring + "★ Pinnacle reached ★" eyebrow). */}
                <option value={3}>Tier 3 (Maxed ★)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-white/70 font-bold uppercase text-[10px]">Age band</span>
              <select
                value={pickerBand}
                onChange={(e) => setPickerBand(e.target.value as AgeBand)}
                className="rounded bg-white/10 border border-white/15 text-white px-2 py-1"
              >
                {AGE_BANDS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 mt-5">
              <input
                type="checkbox"
                checked={pickerFirstEver}
                onChange={(e) => setPickerFirstEver(e.target.checked)}
                className="accent-amber-400"
              />
              <span className="text-white/85 font-bold text-[10px] uppercase">First-ever build</span>
            </label>
          </div>
          <button
            onClick={fireReveal}
            className="w-full px-3 py-2 rounded-lg bg-amber-400/30 border border-amber-300/50 text-amber-50 text-xs font-black active:bg-amber-400/40"
          >
            ✨ Fire reveal
          </button>
        </div>

        {/* Task #34 — kingdom-wide completion celebration preview. Fires
            the one-shot "Your kingdom is at its peak" overlay standalone so
            design can iterate on the moment without needing to grind every
            building to T3 in a live save. */}
        <div className="rounded-2xl border border-yellow-300/30 bg-yellow-400/5 p-4 space-y-2">
          <div className="text-yellow-200 text-xs font-bold uppercase tracking-wider">
            Kingdom complete reveal
          </div>
          <p className="text-white/70 text-[11px] leading-snug">
            Plays when every building hits T3 in a real save (gated by a
            persisted one-shot flag).
          </p>
          <button
            onClick={() => setKingdomCompleteSeq((s) => s + 1)}
            className="w-full px-3 py-2 rounded-lg bg-yellow-400/30 border border-yellow-300/60 text-yellow-50 text-xs font-black active:bg-yellow-400/40"
          >
            👑 Fire kingdom-complete reveal
          </button>
        </div>

        <LedgerPanel stats={stats} />

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <div className="text-purple-200 text-xs font-bold uppercase tracking-wider">
            Stat Sliders
          </div>
          {STAT_ORDER.map((k) => {
            const meta = STAT_META[k];
            return (
              <div key={k}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-white/85 font-bold flex items-center gap-1">
                    <span className="select-none">{meta.emoji}</span>
                    {meta.shortLabel}
                  </span>
                  <span className="text-purple-200 font-mono">{stats[k]}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={stats[k]}
                  onChange={(e) => update(k, parseInt(e.target.value, 10))}
                  className="w-full accent-purple-400"
                  aria-label={`${meta.shortLabel} value`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {kingdomCompleteSeq > 0 ? (
        <KingdomCompleteReveal
          key={`kingdom-complete-${kingdomCompleteSeq}`}
          turn={42}
          coinsLifetimeSpent={1750}
          onClose={() => setKingdomCompleteSeq(0)}
        />
      ) : null}

      {reveal && revealBuilding && revealTierDef ? (
        <KingdomUpgradeReveal
          key={`${reveal.buildingId}-${reveal.tier}-${reveal.firstEver}-${reveal.ageBand}-${Date.now()}`}
          buildingId={revealBuilding.id}
          emoji={revealBuilding.emoji}
          buildingName={revealBuilding.name}
          tier={reveal.tier}
          cost={revealTierDef.cost}
          // Demo: pretend the player walked in with 500 coins so the
          // tick-down has somewhere to count down from regardless of
          // which building/tier the picker chose.
          coinsBefore={500}
          tierPreview={revealTierDef.preview[reveal.ageBand]}
          firstEver={reveal.firstEver}
          onClose={() => setReveal(null)}
        />
      ) : null}
    </div>
  );
}
