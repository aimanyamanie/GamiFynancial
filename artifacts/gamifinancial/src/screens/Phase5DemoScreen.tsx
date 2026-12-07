/**
 * Phase 5 — Demo route (`/demo/phase-5`).
 *
 * Bypasses GameProvider so saved state is never touched. Lets the developer
 * launch the Hustle Cousin invite, the Coin Catcher game itself, and each
 * of the four bosses in isolation. After a session ends, returns to the
 * menu via a result card.
 */
import { useState } from "react";
import { BOSSES, type BossId } from "../data/bosses";
import { CoinCatcherGame } from "../components/CoinCatcherGame";
import { HustleCousinInvite } from "../components/HustleCousinInvite";
import { DebtDragonBattle } from "../components/bosses/DebtDragonBattle";
import { FOMOPhantomBattle } from "../components/bosses/FOMOPhantomBattle";
import { ScamShadowBattle } from "../components/bosses/ScamShadowBattle";
import { InflationHydraBattle } from "../components/bosses/InflationHydraBattle";
import { AGE_BANDS } from "../data/avatars";
import type { AgeBand } from "../data/avatars";

type Mode =
  | { kind: "menu" }
  | { kind: "invite" }
  | { kind: "coinCatcher" }
  | { kind: "boss"; id: BossId }
  | { kind: "result"; label: string };

export function Phase5DemoScreen() {
  const [ageBand, setAgeBand] = useState<AgeBand>("14-17");
  const [mode, setMode] = useState<Mode>({ kind: "menu" });

  const back = (label: string) => setMode({ kind: "result", label });

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 text-white p-4">
      <div className="max-w-md mx-auto space-y-4 pb-safe">
        <div className="text-center pt-2">
          <h1 className="text-2xl font-black">Phase 5 — Mini-games & Bosses</h1>
          <p className="text-purple-300 text-xs mt-1">
            Demo route. Bypasses GameProvider. Save data untouched.
          </p>
        </div>

        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <div className="text-[10px] uppercase tracking-wider font-black text-purple-200 mb-2">
            Age Band
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {AGE_BANDS.map((b) => (
              <button
                key={b.id}
                onClick={() => setAgeBand(b.id as AgeBand)}
                className={`rounded-lg px-2 py-1.5 text-xs font-bold border transition-colors ${
                  ageBand === b.id
                    ? "bg-white/15 border-white/30 text-white"
                    : "bg-white/5 border-white/10 text-purple-200"
                }`}
              >
                <span aria-hidden className="mr-1">{b.modeIcon}</span>
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {mode.kind === "menu" && (
          <div className="space-y-2.5">
            <DemoButton
              label="💼 Hustle Cousin invite"
              sublabel="Diegetic Coin Catcher invitation"
              onClick={() => setMode({ kind: "invite" })}
            />
            <DemoButton
              label="🪙 Coin Catcher game"
              sublabel="20-second arcade burst"
              onClick={() => setMode({ kind: "coinCatcher" })}
            />
            {BOSSES.map((b) => (
              <DemoButton
                key={b.id}
                label={`${b.emoji} ${b.name}`}
                sublabel={`${b.world} · ${b.mechanic.replace(/-/g, " ")}`}
                onClick={() => setMode({ kind: "boss", id: b.id })}
              />
            ))}
          </div>
        )}

        {mode.kind === "invite" && (
          <HustleCousinInvite
            ageBand={ageBand}
            onAccept={() => back("Accepted Hustle Cousin invite")}
            onDecline={() => back("Declined Hustle Cousin invite")}
          />
        )}
        {mode.kind === "coinCatcher" && (
          <CoinCatcherGame onComplete={(c) => back(`Coin Catcher → +${c} coins`)} />
        )}
        {mode.kind === "boss" && (
          <BossDemoRunner
            id={mode.id}
            onDone={(won, score) =>
              back(`${mode.kind === "boss" ? mode.id : ""}: ${won ? "WON" : "LOST"} (score ${score})`)
            }
          />
        )}

        {mode.kind === "result" && (
          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 text-center">
            <div className="text-white font-bold text-sm">{mode.label}</div>
            <button
              onClick={() => setMode({ kind: "menu" })}
              className="mt-3 py-2 px-4 bg-white/10 rounded-xl text-white text-xs font-bold"
            >
              Back to menu
            </button>
          </div>
        )}

        <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-[11px] text-purple-200 leading-relaxed">
          <div className="font-black text-white mb-1">Hard rules in effect</div>
          <ul className="list-disc list-inside space-y-0.5">
            <li>All transitions ≤ 2.0s.</li>
            <li>Coin Catcher always gated by Hustle Cousin invite (no unsolicited launches).</li>
            <li>Impulse Monster cameos in 2 of 4 bosses (Debt Dragon, FOMO Phantom).</li>
            <li>Bosses world-gated by quest milestones in the live game (this demo bypasses gates).</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function DemoButton({
  label,
  sublabel,
  onClick,
}: {
  label: string;
  sublabel: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-2xl px-4 py-3 bg-white/5 border border-white/10 active:opacity-80 transition-opacity min-touch"
    >
      <div className="text-white font-black text-sm">{label}</div>
      <div className="text-purple-200 text-xs mt-0.5">{sublabel}</div>
    </button>
  );
}

function BossDemoRunner({
  id,
  onDone,
}: {
  id: BossId;
  onDone: (won: boolean, score: number) => void;
}) {
  if (id === "debt-dragon") return <DebtDragonBattle onComplete={onDone} />;
  if (id === "fomo-phantom") return <FOMOPhantomBattle onComplete={onDone} />;
  if (id === "scam-shadow") return <ScamShadowBattle onComplete={onDone} />;
  if (id === "inflation-hydra") return <InflationHydraBattle onComplete={onDone} />;
  return null;
}
