import { motion } from "framer-motion";

interface ReplyChoiceBubbleProps {
  text: string;
  onSelect: () => void;
  disabled?: boolean;
  index: number;
}

export function ReplyChoiceBubble({
  text,
  onSelect,
  disabled,
  index,
}: ReplyChoiceBubbleProps) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, type: "spring", stiffness: 300, damping: 20 }}
      onClick={onSelect}
      disabled={disabled}
      className="w-full text-left bg-purple-500/20 hover:bg-purple-500/30 active:bg-purple-500/40 border border-purple-400/30 rounded-2xl rounded-br-md px-4 py-3 transition-colors min-touch disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <p className="text-white text-sm font-medium leading-snug">{text}</p>
    </motion.button>
  );
}
