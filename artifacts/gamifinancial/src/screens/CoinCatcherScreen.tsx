/**
 * Phase 5 — Coin Catcher screen.
 *
 * Three phases: invite → play → result. Phases live in local state so the
 * GameContext only needs two coarse actions: completeCoinCatcher (banks
 * coins, returns to dashboard) and skipCoinCatcher (no coins, returns to
 * dashboard). Both reroll the next-invite cadence inside the context.
 */
import { useState } from "react";
import { useGame } from "../context/GameContext";
import { HustleCousinInvite } from "../components/HustleCousinInvite";
import { CoinCatcherGame } from "../components/CoinCatcherGame";
import { COIN_CATCHER_RULES } from "../data/coinCatcher";
import { track } from "../services/telemetry";
import { MagnusVerdictChip } from "../components/MagnusVerdictChip";
import { getRoyalAdvisor } from "../data/royalAdvisor";
import type { AppliedDelta } from "../data/kingdomEvents";

// Synthesize a portfolio delta so Magnus can score the mini-game outcome via
// the shared scoreChoiceVerdict helper. Coins caught read as savings gained;
// a net-negative run (more bill penalties than coins) reads as savings lost.
function coinCatcherVerdictDeltas(net: number): AppliedDelta[] {
  if (net === 0) return [];
  return [{ key: "savings", before: 0, after: net, change: net }];
}

export function CoinCatcherScreen() {
  const { state, completeCoinCatcher, skipCoinCatcher } = useGame();
  const [phase, setPhase] = useState<"invite" | "play" | "result">("invite");
  const [coinsEarned, setCoinsEarned] = useState(0);
  const ageBand = state.player.ageBand ?? "14-17";
  const advisor = getRoyalAdvisor(state.player.royalAdvisorId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-950 via-indigo-950 to-purple-950 p-4 flex items-center justify-center pt-safe pb-safe">
      <div className="w-full max-w-md">
        {phase === "invite" && (
          <HustleCousinInvite
            ageBand={ageBand}
            onAccept={() => {
              track("minigame.accepted", { kind: "coinCatcher" });
              setPhase("play");
            }}
            onDecline={() => skipCoinCatcher()}
          />
        )}
        {phase === "play" && (
          <CoinCatcherGame
            onComplete={(coins) => {
              setCoinsEarned(coins);
              setPhase("result");
            }}
          />
        )}
        {phase === "result" && (
          <div className="space-y-3">
            <MagnusVerdictChip
              deltas={coinCatcherVerdictDeltas(coinsEarned)}
              ageBand={ageBand}
              eventId="coin-catcher"
              seedSuffix={coinsEarned}
              advisor={advisor}
            />
            <div className="rounded-3xl bg-gradient-to-br from-amber-900/60 to-orange-900/60 border-2 border-amber-300/40 p-6 text-center">
              <div className="text-6xl mb-2" aria-hidden>🪙</div>
              <div className="text-amber-100 text-[10px] uppercase tracking-wider font-black">
                Hustle Cousin nods
              </div>
              <div className="text-white text-3xl font-black mt-1">+{coinsEarned} coins</div>
              <p className="text-amber-100 text-sm mt-2 leading-relaxed">
                {coinsEarned > 0
                  ? "Not bad. Stash it before he asks for a cut."
                  : "Tough run. He'll deal you in next time."}
              </p>
              <button
                onClick={() => completeCoinCatcher(coinsEarned)}
                className="w-full py-3 bg-amber-400/90 text-amber-950 rounded-2xl font-black mt-4 active:scale-95 transition-transform min-touch"
              >
                Back to the kingdom →
              </button>
            </div>
          </div>
        )}
        <p className="text-purple-300/60 text-[10px] text-center mt-4">
          Mini-game lasts {COIN_CATCHER_RULES.durationSec} seconds. Always optional.
        </p>
      </div>
    </div>
  );
}
