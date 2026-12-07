import { motion } from "framer-motion";
import { getCharacter } from "../data/characters";

interface SpeechBubbleProps {
  characterId: string;
  text: string;
  side: "left" | "right";
  playerEmoji?: string;
}

export function SpeechBubble({ characterId, text, side, playerEmoji }: SpeechBubbleProps) {
  const character = getCharacter(characterId);
  const emoji = characterId === "player" && playerEmoji ? playerEmoji : character.emoji;

  const isLeft = side === "left";

  return (
    <motion.div
      initial={{ opacity: 0, x: isLeft ? -20 : 20, y: 8 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`flex items-end gap-2 ${isLeft ? "flex-row" : "flex-row-reverse"}`}
    >
      <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-xl shrink-0 select-none">
        {emoji}
      </div>
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-3 ${
          isLeft
            ? "bg-white/12 border border-white/15 rounded-bl-md"
            : "bg-purple-500/25 border border-purple-400/30 rounded-br-md"
        }`}
      >
        <div className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${
          isLeft ? "text-purple-300" : "text-purple-200"
        }`}>
          {character.name}
        </div>
        <p className="text-white text-sm leading-snug">{text}</p>
      </div>
    </motion.div>
  );
}
