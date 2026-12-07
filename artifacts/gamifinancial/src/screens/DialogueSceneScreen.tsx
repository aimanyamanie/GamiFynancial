import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { DialogueSceneView } from "../components/DialogueSceneView";

export function DialogueSceneScreen() {
  const { state, submitDialogueChoice, navigateTo } = useGame();
  const scene = state.activeDialogue;
  const playerAvatar = state.player.avatar;

  if (!scene) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900 p-4">
        <div className="text-white text-center">
          <p>No dialogue scene loaded.</p>
          <button
            onClick={() => navigateTo("dashboard")}
            className="mt-4 px-4 py-2 bg-white/10 rounded-lg"
          >
            Back to Kingdom
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between py-3">
          <button
            onClick={() => navigateTo("dashboard")}
            className="text-purple-300 text-sm flex items-center gap-1 min-touch"
          >
            ← Kingdom
          </button>
          <div className="flex items-center gap-2">
            <span className="bg-blue-500/30 border border-blue-400/30 rounded-full px-2.5 py-1 text-blue-200 text-[10px] font-bold uppercase tracking-wider">
              💬 Character Dialogue
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-4 pb-safe">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <DialogueSceneView
              scene={scene}
              onComplete={submitDialogueChoice}
              playerEmoji={playerAvatar?.emoji}
              xpGained={scene.xpReward ?? 10}
              coinsGained={scene.coinReward ?? 5}
            />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
