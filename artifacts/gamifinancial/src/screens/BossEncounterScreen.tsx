/**
 * Phase 5 — Boss Encounter screen.
 *
 * Wraps the four boss mechanics in a common intro → play → result shell.
 * Reads the active boss from GameState; dispatches to the per-mechanic
 * component during the play phase. On result, hands control back to
 * `completeBossEncounter` which awards XP/coins on win and routes to the
 * Kingdom Map regardless.
 *
 * "Retreat" from the intro phase exits without a boss attempt being logged
 * (the player gets a free preview). Once the play phase begins,
 * `boss.attempted` fires and the run is committed.
 */
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { getBoss, type BossId } from "../data/bosses";
import { DebtDragonBattle } from "../components/bosses/DebtDragonBattle";
import { FOMOPhantomBattle } from "../components/bosses/FOMOPhantomBattle";
import { ScamShadowBattle } from "../components/bosses/ScamShadowBattle";
import { InflationHydraBattle } from "../components/bosses/InflationHydraBattle";
import { track } from "../services/telemetry";
import { playSfx } from "../services/audio";
import { MagnusVerdictChip } from "../components/MagnusVerdictChip";
import { getRoyalAdvisor } from "../data/royalAdvisor";
import type { AppliedDelta } from "../data/kingdomEvents";

// Synthesize a portfolio delta so Magnus can score the boss outcome via the
// shared scoreChoiceVerdict helper. A win reads as opportunity gained; a
// loss reads as a mood dip (asymmetric weight inside the scorer pushes it
// firmly into "shake" territory without over-punishing).
function bossVerdictDeltas(won: boolean): AppliedDelta[] {
  if (won) return [{ key: "opportunity", before: 0, after: 10, change: 10 }];
  return [{ key: "mood", before: 0, after: -5, change: -5 }];
}

export function BossEncounterScreen() {
  const { state, completeBossEncounter, markBossPlayStarted } = useGame();
  const bossId = (state.activeBossEncounter?.bossId ?? "debt-dragon") as BossId;
  const boss = getBoss(bossId);
  const ageBand = state.player.ageBand ?? "14-17";
  const advisor = getRoyalAdvisor(state.player.royalAdvisorId);

  const [phase, setPhase] = useState<"intro" | "play" | "result">("intro");
  const [result, setResult] = useState<{ won: boolean; score: number } | null>(null);

  // Phase 6 follow-up — keyboard accessibility. Auto-focus the Begin button
  // on intro mount so a keyboard-only player lands on the primary action
  // without first tabbing past Retreat. Also focus the "Back to the kingdom"
  // button on result so the player can dismiss with Enter.
  const beginRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase === "intro") beginRef.current?.focus();
    if (phase === "result") resultRef.current?.focus();
  }, [phase]);

  const intro =
    ageBand === "10-13" ? boss.introExplorer : ageBand === "18-20" ? boss.introAnalyst : boss.intro;

  const beginPlay = () => {
    // Single source of truth for `boss.attempted` — fires here (Begin) and
    // nowhere else, so intro retreats are not counted as attempts and the
    // attempted/win/loss funnel stays clean.
    track("boss.attempted", { bossId: boss.id });
    markBossPlayStarted();
    setPhase("play");
  };

  const handleDone = (won: boolean, score: number) => {
    // Audio cue on outcome — routed through the consolidated audio service
    // so the global mute toggle silences it. `chime` for a win (positive),
    // `thud` for a loss (heavier weight). Both are < MAX_SFX_DURATION_MS.
    playSfx(won ? "chime" : "thud");
    setResult({ won, score });
    setPhase("result");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 p-4 pt-safe pb-safe flex flex-col items-center justify-center">
      <div className="w-full max-w-md">
        {phase === "intro" && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="rounded-3xl bg-gradient-to-br from-violet-900/60 to-indigo-900/60 border-2 border-violet-300/30 p-6 text-center"
          >
            <div className="text-7xl mb-2 select-none" aria-hidden>{boss.emoji}</div>
            <div className="text-violet-200 text-[10px] uppercase tracking-wider font-black">
              Boss Encounter
            </div>
            <h1 className="text-white text-2xl font-black mt-1">{boss.name}</h1>
            <p className="text-violet-100 text-sm leading-relaxed mt-3">{intro}</p>
            <div className="flex items-center justify-center gap-3 mt-4 text-xs text-amber-200">
              <span>🏆 +{boss.rewardXp} XP</span>
              <span>🪙 +{boss.rewardCoins}</span>
            </div>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => completeBossEncounter(false, 0, true)}
                className="flex-1 py-3 bg-white/10 border border-white/20 rounded-2xl text-white/80 font-bold text-sm active:scale-95 transition-transform min-touch"
              >
                Retreat
              </button>
              <button
                ref={beginRef}
                onClick={beginPlay}
                className="flex-1 py-3 bg-violet-400/90 text-violet-950 rounded-2xl font-black text-sm active:scale-95 transition-transform min-touch"
              >
                Begin →
              </button>
            </div>
          </motion.div>
        )}
        {phase === "play" && (
          <>
            {boss.mechanic === "payment-priority" && <DebtDragonBattle onComplete={handleDone} />}
            {boss.mechanic === "swipe-resist" && <FOMOPhantomBattle onComplete={handleDone} />}
            {boss.mechanic === "spot-the-flag" && <ScamShadowBattle onComplete={handleDone} />}
            {boss.mechanic === "rising-prices" && <InflationHydraBattle onComplete={handleDone} />}
          </>
        )}
        {phase === "result" && result && (
          <div className="space-y-3">
            <MagnusVerdictChip
              deltas={bossVerdictDeltas(result.won)}
              ageBand={ageBand}
              eventId={boss.id}
              seedSuffix={`${result.won ? "win" : "loss"}|${result.score}`}
              advisor={advisor}
            />
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className={`rounded-3xl border-2 p-6 text-center ${
              result.won
                ? "bg-emerald-900/50 border-emerald-300/40"
                : "bg-rose-900/40 border-rose-300/30"
            }`}
          >
            <div className="text-6xl mb-2" aria-hidden>{result.won ? "🏆" : "💔"}</div>
            <div
              className={`text-[10px] uppercase tracking-wider font-black ${
                result.won ? "text-emerald-200" : "text-rose-200"
              }`}
            >
              {result.won ? "Boss Defeated" : "Boss Wins (this round)"}
            </div>
            <h2 className="text-white text-2xl font-black mt-1">{boss.name}</h2>
            {result.won ? (
              <p className="text-emerald-100 text-sm mt-2 leading-relaxed">
                Clean run. The kingdom learned something.
              </p>
            ) : (
              <p className="text-rose-100 text-sm mt-2 leading-relaxed">
                Shake it off. Practice in the worlds, then come back.
              </p>
            )}
            {result.won && (
              <div className="flex items-center justify-center gap-3 mt-3 text-xs text-amber-200">
                <span>🏆 +{boss.rewardXp} XP</span>
                <span>🪙 +{boss.rewardCoins}</span>
              </div>
            )}
            <button
              ref={resultRef}
              onClick={() => completeBossEncounter(result.won, result.score, false)}
              className="w-full py-3 bg-white/15 text-white rounded-2xl font-black mt-4 active:scale-95 transition-transform min-touch"
            >
              Back to the kingdom →
            </button>
          </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
