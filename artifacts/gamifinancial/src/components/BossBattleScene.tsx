import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { DialogueScene } from "../types/interactions";
import { DialogueSceneView } from "./DialogueSceneView";
import { getCharacter } from "../data/characters";

interface BossBattleSceneProps {
  bossId: string;
  rounds: DialogueScene[];
  onComplete: (results: { choiceIndices: number[]; bossHp: number }) => void;
  playerEmoji?: string;
}

export function BossBattleScene({
  bossId,
  rounds,
  onComplete,
  playerEmoji,
}: BossBattleSceneProps) {
  const [currentRound, setCurrentRound] = useState(0);
  const [choiceIndices, setChoiceIndices] = useState<number[]>([]);
  const [bossHp, setBossHp] = useState(rounds.length);
  const [phase, setPhase] = useState<"intro" | "battle" | "done">("intro");

  const boss = getCharacter(bossId);
  const totalRounds = rounds.length;

  const handleRoundComplete = (choiceIndex: number) => {
    const newChoices = [...choiceIndices, choiceIndex];
    setChoiceIndices(newChoices);

    const choice = rounds[currentRound].choices[choiceIndex];
    const hpDelta = choice.bossHpDelta ?? -1;
    const newHp = Math.max(0, Math.min(totalRounds, bossHp + hpDelta));
    setBossHp(newHp);

    if (currentRound + 1 >= totalRounds) {
      setPhase("done");
      setTimeout(() => {
        onComplete({ choiceIndices: newChoices, bossHp: newHp });
      }, 500);
    } else {
      setCurrentRound((r) => r + 1);
    }
  };

  if (phase === "intro") {
    return (
      <div className="flex flex-col gap-5">
        <div className="bg-gradient-to-br from-rose-500/30 to-orange-500/20 border-2 border-rose-400/40 rounded-3xl p-6 text-center">
          <motion.div
            animate={{ rotate: [-4, 4, -4], scale: [1, 1.08, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="text-8xl mb-3 select-none"
          >
            {boss.emoji}
          </motion.div>
          <h2 className="text-white text-2xl font-black leading-tight mb-2">
            {boss.name}
          </h2>
          <div className="inline-block bg-rose-500/30 border border-rose-400/40 rounded-full px-3 py-1 text-rose-200 text-xs font-bold mb-3">
            ⚠️ BOSS BATTLE
          </div>
          <p className="text-rose-100 text-sm leading-relaxed">
            Defeat the {boss.name} with {totalRounds} smart decisions!
          </p>
        </div>

        <button
          onClick={() => setPhase("battle")}
          className="w-full py-4 bg-gradient-to-r from-rose-500 to-orange-500 rounded-2xl font-black text-lg text-white shadow-lg active:scale-95 transition-all min-touch"
        >
          ⚔️ Begin Battle!
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-black/30 border border-white/10 rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <motion.span
              animate={{ rotate: [-5, 5, -5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-2xl select-none"
            >
              {boss.emoji}
            </motion.span>
            <span className="text-white font-bold text-sm">{boss.name}</span>
          </div>
          <span className="text-purple-300 text-xs font-medium">
            Round {currentRound + 1} / {totalRounds}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-red-300 font-bold shrink-0">Boss HP</span>
          <div className="flex gap-1.5 flex-1 justify-center">
            {Array.from({ length: totalRounds }).map((_, i) => (
              <motion.div
                key={i}
                animate={
                  i < bossHp
                    ? { scale: [1, 1.15, 1] }
                    : { scale: 0.8, opacity: 0.35 }
                }
                transition={{ duration: 0.4 }}
                className={`h-4 flex-1 rounded-full transition-colors ${
                  i < bossHp ? "bg-red-400" : "bg-white/15"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {phase === "battle" && currentRound < totalRounds && (
          <motion.div
            key={`round-${currentRound}`}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
          >
            <DialogueSceneView
              scene={rounds[currentRound]}
              onComplete={handleRoundComplete}
              playerEmoji={playerEmoji}
              xpGained={0}
              coinsGained={0}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
