import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { AdvisorReaction } from "../components/AdvisorReaction";
import { ImpulseMonsterMascot } from "../components/ImpulseMonsterMascot";
import { ImpulseMonsterPanel } from "../components/ImpulseMonsterPanel";
import { MagnusVerdictChip } from "../components/MagnusVerdictChip";
import { allocationVerdictDeltas } from "./AllocationChallengeScreen";
import type { AppliedDelta } from "../data/kingdomEvents";
import {
  ROYAL_ADVISORS,
  ROYAL_ADVISOR_IDS,
  getRoyalAdvisor,
  expressionFromDelta,
  type AdvisorExpression,
  type RoyalAdvisorId,
} from "../data/royalAdvisor";
import {
  pickImpulseLine,
  computeImpulseDelta,
  IMPULSE_REACTION_THRESHOLD,
  impulseScoreToVisuals,
  type ImpulseReactionKind,
} from "../data/impulseMonster";
import { CAMEO_CHARACTERS } from "../data/characters";
import type { StatDelta } from "../types/interactions";
import type { AgeBand } from "../data/avatars";

const EXPRESSIONS: AdvisorExpression[] = [
  "neutral",
  "pleased",
  "worried",
  "exasperated",
];

/**
 * Phase 3 demo route — bypasses GameProvider so the saved game is untouched.
 * Surfaces the four advisor expressions, the impulse-monster mascot, and the
 * Task #20 tap-to-open panel behind sliders so a reviewer can verify every
 * state in one place.
 */
export function Phase3DemoScreen() {
  const [riskDelta, setRiskDelta] = useState(0);
  const [savingsDelta, setSavingsDelta] = useState(0);
  const [debtDelta, setDebtDelta] = useState(0);
  const [moodDelta, setMoodDelta] = useState(0);
  const [impulseScore, setImpulseScore] = useState(20);
  const [band, setBand] = useState<AgeBand>("14-17");
  const [overlay, setOverlay] = useState<null | {
    expression: AdvisorExpression;
    text: string;
  }>(null);
  const [lastReaction, setLastReaction] = useState<
    null | { kind: ImpulseReactionKind; line: string }
  >(null);
  const [hasUnread, setHasUnread] = useState(false);
  const [wobbleKey, setWobbleKey] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [coinCatcherNet, setCoinCatcherNet] = useState(8);
  const [verdictSeedSalt, setVerdictSeedSalt] = useState(0);
  // Task #26 — demo-only advisor toggle. Drives the advisor prop on every
  // surface in this screen (overlay, panel, verdict chip) so a reviewer can
  // sanity-check both Magnus and Maeve without touching the live save.
  const [demoAdvisorId, setDemoAdvisorId] = useState<RoyalAdvisorId>("magnus");
  const demoAdvisor = getRoyalAdvisor(demoAdvisorId);

  const liveDelta: StatDelta = {
    risk: riskDelta,
    savings: savingsDelta,
    debt: debtDelta,
    mood: moodDelta,
  };
  const liveExpression = expressionFromDelta(liveDelta);
  const liveImpulseDelta = computeImpulseDelta(liveDelta);
  const visuals = impulseScoreToVisuals(impulseScore);

  const cameos = useMemo(() => CAMEO_CHARACTERS, []);

  // Mirrors the helpers inside CoinCatcherScreen / BossEncounterScreen so the
  // preview reads from the exact same scoring path the live screens use.
  // Coin Catcher net coins read as savings ±; boss outcomes read as
  // opportunity ↑ (win) or mood ↓ (loss).
  const swipeDeltas: AppliedDelta[] = useMemo(() => {
    const keys: Array<keyof StatDelta> = ["risk", "savings", "debt", "mood"];
    return keys
      .map((k) => ({
        key: k,
        before: 50,
        after: 50 + (liveDelta[k] ?? 0),
        change: liveDelta[k] ?? 0,
      }))
      .filter((d) => d.change !== 0) as AppliedDelta[];
  }, [liveDelta]);
  const coinCatcherDeltas: AppliedDelta[] = useMemo(
    () =>
      coinCatcherNet === 0
        ? []
        : [{ key: "savings", before: 0, after: coinCatcherNet, change: coinCatcherNet }],
    [coinCatcherNet]
  );
  const bossWinDeltas: AppliedDelta[] = useMemo(
    () => [{ key: "opportunity", before: 0, after: 10, change: 10 }],
    []
  );
  const bossLossDeltas: AppliedDelta[] = useMemo(
    () => [{ key: "mood", before: 0, after: -5, change: -5 }],
    []
  );
  // Three representative allocation outcomes — each runs through the same
  // allocationVerdictDeltas helper the live AllocationChallengeScreen uses,
  // so copy review across all four chip surfaces stays in one place.
  const allocationPresets: ReadonlyArray<{
    id: string;
    label: string;
    combined: StatDelta;
  }> = useMemo(
    () => [
      {
        id: "balanced",
        label: "Balanced (savings + investment)",
        combined: { savings: 10, investment: 8, business: 4 },
      },
      {
        id: "leveraged",
        label: "Leveraged (debt up, risk up)",
        combined: { debt: 12, risk: 6, investment: 6 },
      },
      {
        id: "starved",
        label: "Starved (penalties bite)",
        combined: { health: -6, mood: -5, savings: 4 },
      },
    ],
    []
  );
  const [allocationPresetIdx, setAllocationPresetIdx] = useState(0);
  const allocationDeltas: AppliedDelta[] = useMemo(
    () => allocationVerdictDeltas(allocationPresets[allocationPresetIdx].combined),
    [allocationPresets, allocationPresetIdx]
  );

  function fireOverlay(expression: AdvisorExpression) {
    setOverlay({
      expression,
      text:
        expression === "pleased"
          ? "That's the choice that quietly compounds."
          : expression === "worried"
          ? "Hmm. We may feel that one in a few turns."
          : expression === "exasperated"
          ? "Well. That happened."
          : "A small choice. Let's see where it lands.",
    });
  }

  function fireReaction(kind: ImpulseReactionKind) {
    setLastReaction({ kind, line: pickImpulseLine(kind, band) });
    setHasUnread(true);
    setWobbleKey((k) => k + 1);
  }

  function applyLiveAsImpulseStep() {
    const next = Math.max(0, Math.min(100, impulseScore + liveImpulseDelta));
    setImpulseScore(next);
    if (liveImpulseDelta >= IMPULSE_REACTION_THRESHOLD) fireReaction("taunt");
    else if (liveImpulseDelta <= -IMPULSE_REACTION_THRESHOLD) fireReaction("sulk");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-950 via-indigo-950 to-purple-950 text-white">
      <div className="max-w-md mx-auto p-4 space-y-4 pb-32">
        <header className="text-center pt-2">
          <div className="text-xs font-bold uppercase tracking-[0.25em] text-purple-300">
            Demo · Phase 3
          </div>
          <h1 className="text-2xl font-black mt-1">Character & Voice</h1>
          <p className="text-purple-200/80 text-sm mt-1">
            Royal Advisor expressions · cameo NPCs · Impulse Monster mascot
          </p>
        </header>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <h2 className="font-bold text-sm">
            Royal Advisor — current pick:{" "}
            <span className="text-yellow-300">{demoAdvisor.name}</span>
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {ROYAL_ADVISOR_IDS.map((id) => {
              const adv = ROYAL_ADVISORS[id];
              const selected = demoAdvisorId === id;
              return (
                <button
                  key={id}
                  onClick={() => setDemoAdvisorId(id)}
                  className={`rounded-lg p-2 border text-left ${
                    selected
                      ? "bg-yellow-400/10 border-yellow-300/40"
                      : "bg-white/5 border-white/10"
                  }`}
                  aria-pressed={selected}
                >
                  <div className="text-2xl" aria-hidden>{adv.portraitEmoji}</div>
                  <div className="font-bold text-xs mt-1">{adv.name}</div>
                  <div className="opacity-80 mt-0.5 text-[10px] italic">"{adv.sample}"</div>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-purple-200/70">
            Demo-only toggle — drives the advisor prop on every surface below.
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <h2 className="font-bold text-sm">Stat delta → expression</h2>
          <DeltaSlider label="Risk Δ" value={riskDelta} onChange={setRiskDelta} />
          <DeltaSlider label="Savings Δ" value={savingsDelta} onChange={setSavingsDelta} />
          <DeltaSlider label="Debt Δ" value={debtDelta} onChange={setDebtDelta} />
          <DeltaSlider label="Mood Δ" value={moodDelta} onChange={setMoodDelta} />
          <div className="text-xs">
            Mapped expression:{" "}
            <span className="font-bold text-yellow-300">{liveExpression}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {EXPRESSIONS.map((e) => (
              <button
                key={e}
                onClick={() => fireOverlay(e)}
                className="text-xs font-bold py-2 rounded-lg bg-indigo-500/30 border border-indigo-300/30 active:scale-95"
              >
                Preview "{e}"
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-bold text-sm">Magnus's verdict chip</h2>
            <span className="text-[10px] uppercase tracking-wider text-purple-200/70">
              Task #21 preview
            </span>
          </div>
          <p className="text-[11px] text-purple-200/80 leading-snug">
            Same chip the live game renders after swipes, mini-games, bosses,
            and allocation outcomes. Swipe sliders above drive the mixed-delta
            preview; the slider below drives the Coin Catcher preview. Re-roll
            cycles the per-band line pool.
          </p>
          <div className="flex gap-2">
            {(["10-13", "14-17", "18-20"] as AgeBand[]).map((b) => (
              <button
                key={b}
                onClick={() => setBand(b)}
                className={`flex-1 text-xs font-bold py-2 rounded-lg ${band === b ? "bg-purple-500" : "bg-white/10"}`}
              >
                {b}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider font-black text-purple-200/80">
              Swipe consequence (mixed deltas from sliders above)
            </div>
            {swipeDeltas.length > 0 ? (
              <MagnusVerdictChip
                deltas={swipeDeltas}
                ageBand={band}
                eventId="demo-swipe"
                seedSuffix={`${band}|${verdictSeedSalt}|${riskDelta}|${savingsDelta}|${debtDelta}|${moodDelta}`}
                advisor={demoAdvisor}
              />
            ) : (
              <div className="text-[11px] italic opacity-60 rounded-lg border border-dashed border-white/15 p-2">
                Move any stat slider above to score a swipe verdict.
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider font-black text-purple-200/80">
              Coin Catcher net result
            </div>
            <label className="block text-xs">
              <div className="flex items-center justify-between mb-1">
                <span>Net coins</span>
                <span className="font-bold tabular-nums">
                  {coinCatcherNet >= 0 ? "+" : ""}
                  {coinCatcherNet}
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={20}
                step={1}
                value={coinCatcherNet}
                onChange={(e) => setCoinCatcherNet(Number(e.target.value))}
                className="w-full"
                aria-label="Coin Catcher net coins"
              />
            </label>
            {coinCatcherDeltas.length > 0 ? (
              <MagnusVerdictChip
                deltas={coinCatcherDeltas}
                ageBand={band}
                eventId="coin-catcher"
                seedSuffix={`${band}|${verdictSeedSalt}|${coinCatcherNet}`}
                advisor={demoAdvisor}
              />
            ) : (
              <div className="text-[11px] italic opacity-60 rounded-lg border border-dashed border-white/15 p-2">
                A break-even run shows no chip (matches live behavior).
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider font-black text-purple-200/80">
              Boss result
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="text-[10px] font-bold opacity-70">Win</div>
                <MagnusVerdictChip
                  deltas={bossWinDeltas}
                  ageBand={band}
                  eventId="demo-boss"
                  seedSuffix={`${band}|${verdictSeedSalt}|win`}
                  advisor={demoAdvisor}
                />
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-bold opacity-70">Loss</div>
                <MagnusVerdictChip
                  deltas={bossLossDeltas}
                  ageBand={band}
                  eventId="demo-boss"
                  seedSuffix={`${band}|${verdictSeedSalt}|loss`}
                  advisor={demoAdvisor}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider font-black text-purple-200/80">
              Allocation outcome
            </div>
            <div className="grid grid-cols-3 gap-2">
              {allocationPresets.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setAllocationPresetIdx(i)}
                  className={`text-[10px] font-bold py-2 px-1 rounded-lg leading-tight ${
                    allocationPresetIdx === i
                      ? "bg-purple-500 text-white"
                      : "bg-white/10 text-purple-100"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {allocationDeltas.length > 0 ? (
              <MagnusVerdictChip
                deltas={allocationDeltas}
                ageBand={band}
                eventId={`allocation-${allocationPresets[allocationPresetIdx].id}`}
                seedSuffix={`${band}|${verdictSeedSalt}`}
                advisor={demoAdvisor}
              />
            ) : (
              <div className="text-[11px] italic opacity-60 rounded-lg border border-dashed border-white/15 p-2">
                No combined-delta movement → no chip.
              </div>
            )}
          </div>

          <button
            onClick={() => setVerdictSeedSalt((n) => n + 1)}
            className="w-full text-xs font-bold py-2 rounded-lg bg-indigo-500/30 border border-indigo-300/30 active:scale-95"
          >
            Re-roll verdict lines
          </button>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2">
          <h2 className="font-bold text-sm">Cameo NPCs ({cameos.length})</h2>
          <ul className="grid grid-cols-1 gap-2">
            {cameos.map((c) => (
              <li
                key={c.id}
                className="flex gap-3 items-start rounded-lg p-2 bg-black/20 border border-white/10"
              >
                <span className="text-2xl select-none shrink-0" aria-hidden>
                  {c.emoji}
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-xs">{c.name}</div>
                  <div className="text-[11px] opacity-80 leading-snug">{c.bio}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <h2 className="font-bold text-sm">Impulse Monster</h2>
          <div className="text-xs flex items-center justify-between">
            <span>Score</span>
            <span className="font-bold">
              {Math.round(impulseScore)} · {visuals.moodLabel}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={impulseScore}
            onChange={(e) => setImpulseScore(Number(e.target.value))}
            className="w-full"
            aria-label="Impulse score"
          />
          <div className="text-xs flex items-center justify-between">
            <span>Live impulse Δ from sliders</span>
            <span className="font-bold">{liveImpulseDelta >= 0 ? "+" : ""}{liveImpulseDelta}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setBand("10-13")}
              className={`flex-1 text-xs font-bold py-2 rounded-lg ${band === "10-13" ? "bg-purple-500" : "bg-white/10"}`}
            >
              10–13
            </button>
            <button
              onClick={() => setBand("14-17")}
              className={`flex-1 text-xs font-bold py-2 rounded-lg ${band === "14-17" ? "bg-purple-500" : "bg-white/10"}`}
            >
              14–17
            </button>
            <button
              onClick={() => setBand("18-20")}
              className={`flex-1 text-xs font-bold py-2 rounded-lg ${band === "18-20" ? "bg-purple-500" : "bg-white/10"}`}
            >
              18–20
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => fireReaction("taunt")}
              className="flex-1 text-xs font-bold py-2 rounded-lg bg-fuchsia-500/40 border border-fuchsia-300/30"
            >
              Random Taunt
            </button>
            <button
              onClick={() => fireReaction("sulk")}
              className="flex-1 text-xs font-bold py-2 rounded-lg bg-slate-500/40 border border-slate-300/30"
            >
              Random Sulk
            </button>
          </div>
          <button
            onClick={applyLiveAsImpulseStep}
            className="w-full text-xs font-bold py-2 rounded-lg bg-yellow-500/40 border border-yellow-300/40"
          >
            Apply slider Δ as a swipe step
          </button>
          <button
            onClick={() => {
              setPanelOpen(true);
              setHasUnread(false);
            }}
            className="w-full text-xs font-bold py-2 rounded-lg bg-purple-500/40 border border-purple-300/30"
          >
            Open Impulse Panel
          </button>
          {lastReaction && (
            <div className="text-[11px] opacity-80">
              Last reaction: <em>"{lastReaction.line}"</em> ({lastReaction.kind})
            </div>
          )}
        </section>
      </div>

      <AnimatePresence>
        {overlay && (
          <div className="fixed inset-x-4 bottom-24 z-40">
            <AdvisorReaction
              key="adv"
              text={overlay.text}
              direction="right"
              expression={overlay.expression}
              advisor={demoAdvisor}
              onComplete={() => setOverlay(null)}
            />
          </div>
        )}
      </AnimatePresence>

      <ImpulseMonsterMascot
        score={impulseScore}
        hasUnread={hasUnread}
        wobbleKey={wobbleKey}
        onClick={() => {
          setPanelOpen(true);
          setHasUnread(false);
        }}
      />
      <AnimatePresence>
        {panelOpen && (
          <ImpulseMonsterPanel
            key="panel"
            score={impulseScore}
            band={band}
            lastReaction={lastReaction}
            advisor={demoAdvisor}
            onClose={() => setPanelOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function DeltaSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block text-xs">
      <div className="flex items-center justify-between mb-1">
        <span>{label}</span>
        <span className="font-bold tabular-nums">{value >= 0 ? "+" : ""}{value}</span>
      </div>
      <input
        type="range"
        min={-15}
        max={15}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}
