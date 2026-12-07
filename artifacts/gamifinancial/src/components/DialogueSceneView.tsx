import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { DialogueScene, ReplyChoice } from "../types/interactions";
import { SpeechBubble } from "./SpeechBubble";
import { ReplyChoiceBubble } from "./ReplyChoiceBubble";
import { ConsequenceReveal } from "./ConsequenceReveal";

interface DialogueSceneViewProps {
  scene: DialogueScene;
  onComplete: (choiceIndex: number) => void;
  playerEmoji?: string;
  xpGained: number;
  coinsGained: number;
}

type Phase = "dialogue" | "choosing" | "reaction" | "consequence";

export function DialogueSceneView({
  scene,
  onComplete,
  playerEmoji,
  xpGained,
  coinsGained,
}: DialogueSceneViewProps) {
  const [visibleLines, setVisibleLines] = useState(1);
  const [phase, setPhase] = useState<Phase>("dialogue");
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const [reactionLineIdx, setReactionLineIdx] = useState(0);

  const allLinesShown = visibleLines >= scene.lines.length;
  const chosenChoice: ReplyChoice | null =
    chosenIndex !== null ? scene.choices[chosenIndex] : null;

  const handleTapToAdvance = useCallback(() => {
    if (phase === "dialogue" && !allLinesShown) {
      setVisibleLines((v) => Math.min(v + 1, scene.lines.length));
    } else if (phase === "dialogue" && allLinesShown) {
      setPhase("choosing");
    } else if (phase === "reaction" && chosenChoice?.nextLines) {
      if (reactionLineIdx < chosenChoice.nextLines.length - 1) {
        setReactionLineIdx((i) => i + 1);
      } else {
        setPhase("consequence");
      }
    }
  }, [phase, allLinesShown, scene.lines.length, chosenChoice, reactionLineIdx]);

  const handleChoose = (index: number) => {
    setChosenIndex(index);
    const choice = scene.choices[index];
    if (choice.nextLines && choice.nextLines.length > 0) {
      setPhase("reaction");
      setReactionLineIdx(0);
    } else {
      setPhase("consequence");
    }
  };

  if (phase === "consequence" && chosenChoice) {
    return (
      <ConsequenceReveal
        shortLesson={chosenChoice.shortLesson ?? "Every choice shapes your kingdom."}
        statDelta={chosenChoice.statDelta}
        xpGained={xpGained}
        coinsGained={coinsGained}
        onContinue={() => onComplete(chosenIndex!)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3" onClick={handleTapToAdvance}>
      <AnimatePresence>
        {scene.lines.slice(0, visibleLines).map((line, i) => (
          <SpeechBubble
            key={`line-${i}`}
            characterId={line.characterId}
            text={line.text}
            side={line.characterId === "player" ? "right" : "left"}
            playerEmoji={playerEmoji}
          />
        ))}
      </AnimatePresence>

      {phase === "reaction" && chosenChoice?.nextLines && (
        <AnimatePresence>
          {chosenChoice.nextLines.slice(0, reactionLineIdx + 1).map((line, i) => (
            <SpeechBubble
              key={`react-${i}`}
              characterId={line.characterId}
              text={line.text}
              side={line.characterId === "player" ? "right" : "left"}
              playerEmoji={playerEmoji}
            />
          ))}
        </AnimatePresence>
      )}

      {phase === "dialogue" && !allLinesShown && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-purple-400 text-xs mt-2"
        >
          Tap to continue...
        </motion.div>
      )}

      {(phase === "choosing" || (phase === "dialogue" && allLinesShown)) && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col gap-2 mt-2"
        >
          {scene.choices.map((choice, i) => (
            <ReplyChoiceBubble
              key={i}
              text={choice.text}
              onSelect={() => handleChoose(i)}
              index={i}
            />
          ))}
        </motion.div>
      )}

      {phase === "reaction" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-purple-400 text-xs mt-2"
        >
          Tap to continue...
        </motion.div>
      )}
    </div>
  );
}
