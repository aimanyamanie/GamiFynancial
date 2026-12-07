import { motion, AnimatePresence } from "framer-motion";
import { useGame } from "../context/GameContext";
import { QUEST_CONCEPTS } from "../data/ageContent";

const CORRECT_MESSAGES = [
  { headline: "Brilliant! 🌟", sub: "You nailed it — that's the smart money move!" },
  { headline: "Financial Genius! 🧠", sub: "That's exactly how smart investors think." },
  { headline: "Money Master! 💪", sub: "You're building serious money knowledge!" },
  { headline: "Perfect! 🎯", sub: "Spot on — keep that wisdom going!" },
  { headline: "Outstanding! 🚀", sub: "Your kingdom grows stronger with every right answer!" },
];

const WRONG_MESSAGES = [
  { headline: "Good try! 💡", sub: "Every question is a chance to grow. Here's the insight:" },
  { headline: "Learning moment! 📚", sub: "This one's tricky — here's the key idea:" },
  { headline: "Getting closer! 🌱", sub: "You're building knowledge! Here's what the experts say:" },
  { headline: "No worries! 🤗", sub: "The best investors keep learning. Here's why:" },
];

const BUILDING_EMOJIS: Record<string, string> = {
  "Emergency Shield":            "🛡️",
  "Piggy Bank Cottage":          "🛖",
  "The Budget Bakery":           "🥐",
  "Needs & Wants Market":        "🛒",
  "Safety Net Station":          "🛡️",
  "Smart Shopper Shop":          "🛍️",
  "Goal Setter's Gazebo":        "🎯",
  "Pause & Reflect Pavilion":    "⏸️",
  "Budget Blueprint Tower":      "📋",
  "Friendship Finance Hall":     "🤝",
  "First Bank Branch":           "🏦",
  "Interest Income Inn":         "💹",
  "Debit Card Depot":            "💳",
  "Fee-Free Finance Fort":       "🏰",
  "Cyber Security Citadel":      "🔒",
  "Compound Castle":             "🏰",
  "Risk & Reward Tower":         "🏙️",
  "Diversification Dome":        "🏛️",
  "Early Start Observatory":     "🌅",
  "Index Fund Island":           "🗺️",
  "Steady Hands Stronghold":     "🤲",
  "Asset Mix Manor":             "⚖️",
  "Rule of 72 Research Lab":     "🔬",
  "Low-Fee Lighthouse":          "🔦",
  "DCA Strategy Station":        "📊",
  "Break-Even Bakery":           "🏭",
  "Growth Factory":              "📈",
  "Revenue Records Room":        "📒",
  "Pricing Lab":                 "🧪",
  "Supply & Demand Docks":       "⚓",
  "Cost Control Center":         "🎛️",
  "Loyalty Lounge":              "👑",
  "Lemonade Stand":              "🍋",
  "Pricing Power Pavilion":      "💲",
  "Cash Flow Vault":             "💵",
  "Inflation Defense Tower":     "🌪️",
  "Bull Market Observatory":     "🔭",
  "Rebalance Roundtable":        "🔄",
  "Bear Market Bunker":          "🐻",
  "Liquidity Reserve Lodge":     "💧",
  "Risk Tolerance Tower":        "🎚️",
  "Retirement Rocket Base":      "🚀",
  "Rational Investor Room":      "🧠",
  "P/E Ratio Observatory":       "🔭",
  "Balance Sheet Boardroom":     "📋",
  "Margin Analysis Mansion":     "📊",
  "Financial Statements Fortress": "🏛️",
  "NPV Analysis Tower":          "🏗️",
  "IRR Strategy Suite":          "📈",
  "Sharpe Ratio Research Hub":   "🔬",
  "Lifecycle Portfolio Lab":     "🧬",
  "Rebalance Workshop":          "⚖️",
  "Allocation Atelier":          "🎨",
  "Compounding Curve Conservatory": "📈",
  "Safety Vault":                "🔐",
  "Growth Greenhouse":           "🌱",
};

const LEVEL_NAMES = ["Savings Sprout", "Budget Builder", "Investment Explorer", "Money Master", "Finance Legend"];

const NEXT_WORLD_UNLOCKS = [
  { name: "Banking Bay",       xp: 150,  icon: "🏦" },
  { name: "Investment Island", xp: 300,  icon: "🏝️" },
  { name: "Business Factory",  xp: 500,  icon: "🏭" },
  { name: "Investor's Tower", xp: 700, icon: "🏛️" },
];

const BOSS_THRESHOLD = 5;

export function FeedbackScreen() {
  const { state, backToKingdom, startQuest, getNextQuest } = useGame();
  const { lastQuestResult, player } = state;

  if (!lastQuestResult) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900">
        <div className="text-white">No result to show.</div>
      </div>
    );
  }

  const { quest, selectedOptionId, isCorrect, xpGained, coinsGained, oldLevel, newLevel, newBuildingUnlocked } = lastQuestResult;
  const didLevelUp = newLevel > oldLevel;
  const msgList = isCorrect ? CORRECT_MESSAGES : WRONG_MESSAGES;
  const message = msgList[quest.id.charCodeAt(quest.id.length - 1) % msgList.length];
  const buildingEmoji = newBuildingUnlocked ? (BUILDING_EMOJIS[newBuildingUnlocked] ?? "🏗️") : null;

  // Progress toward next world
  const nextWorld = NEXT_WORLD_UNLOCKS.find((w) => w.xp > player.xp);
  const nextWorldIdx = nextWorld ? NEXT_WORLD_UNLOCKS.indexOf(nextWorld) : -1;
  const prevWorldXp = nextWorldIdx > 0 ? NEXT_WORLD_UNLOCKS[nextWorldIdx - 1].xp : 0;
  const progressPct = nextWorld
    ? Math.min(100, Math.round(((player.xp - prevWorldXp) / (nextWorld.xp - prevWorldXp)) * 100))
    : null;
  const xpToNextWorld = nextWorld ? nextWorld.xp - player.xp : null;

  // Boss teaser — count BOTH legacy bv-* quests AND age-aware concepts whose
  // world is Budget Village so the teaser stays accurate after the age-aware
  // content rollout.
  const completedSet = new Set(player.completedQuestIds);
  const legacyBv = player.completedQuestIds.filter((id) => id.startsWith("bv-")).length;
  const ageAwareBv = QUEST_CONCEPTS.filter(
    (c) => c.world === "Budget Village" && completedSet.has(c.id)
  ).length;
  const bvDone = legacyBv + ageAwareBv;
  const showBossTeaser = bvDone >= 3 && bvDone < BOSS_THRESHOLD;

  // First quest celebration
  const isFirstQuestDone = player.completedQuestIds.length === 1;

  const handleNextQuest = () => {
    const next = getNextQuest();
    if (next) startQuest(next);
    else backToKingdom();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900 flex flex-col">
      {/* Header */}
      <div className="bg-black/20 border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto">
          <button
            onClick={backToKingdom}
            className="text-purple-300 text-sm py-3 flex items-center gap-1 min-touch"
          >
            ← Kingdom Map
          </button>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 flex flex-col gap-4 pb-safe">

          {/* First quest achievement badge */}
          {isFirstQuestDone && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              className="bg-gradient-to-r from-emerald-500/30 to-teal-500/30 border-2 border-emerald-400/50 rounded-2xl p-3 text-center"
            >
              <div className="text-2xl select-none mb-0.5">🎖️</div>
              <div className="text-emerald-200 font-black text-sm">First Quest Complete!</div>
              <div className="text-emerald-300 text-xs mt-0.5">Your kingdom has begun. Keep going!</div>
            </motion.div>
          )}

          {/* Result Banner */}
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className={`rounded-3xl p-6 text-center shadow-2xl ${
              isCorrect
                ? "bg-gradient-to-br from-green-400 to-emerald-600"
                : "bg-gradient-to-br from-amber-400 to-orange-500"
            }`}
          >
            <motion.div
              animate={isCorrect ? { rotate: [0, -10, 10, -10, 0], scale: [1, 1.2, 1] } : { scale: [1, 1.1, 1] }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-6xl mb-3 select-none"
            >
              {isCorrect ? "🎉" : "💡"}
            </motion.div>
            <h2 className="text-white text-3xl font-black">{message.headline}</h2>
            <p className="text-white/90 mt-1 text-base leading-snug">{message.sub}</p>
          </motion.div>

          {/* Level Up Celebration */}
          <AnimatePresence>
            {didLevelUp && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 280, damping: 16, delay: 0.2 }}
                className="bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 rounded-2xl p-5 text-center shadow-lg border-2 border-yellow-300"
              >
                <div className="text-4xl select-none mb-1">🎊</div>
                <div className="text-purple-900 font-black text-2xl tracking-tight">LEVEL UP!</div>
                <div className="flex justify-center gap-1.5 text-xl my-2 select-none">⭐ ⭐ ⭐</div>
                <div className="text-purple-800 font-bold text-sm">
                  You reached <span className="font-black">Level {newLevel}</span> —&nbsp;
                  <span className="font-black">{LEVEL_NAMES[newLevel - 1] ?? "Finance Legend"}</span>!
                </div>
                {newLevel < 5 && (
                  <div className="text-purple-700 text-xs mt-1">
                    New quests and worlds may now be unlocked 🗺️
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Building Kingdom Upgrade (prominent) ───────────── */}
          {newBuildingUnlocked && buildingEmoji && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.32 }}
              className="rounded-2xl overflow-hidden border-2 border-blue-400/50"
            >
              <div className="bg-blue-500/25 border-b border-blue-400/30 px-4 py-2 text-center">
                <span className="text-blue-200 font-black text-sm uppercase tracking-widest">
                  🏗️ Kingdom Upgraded!
                </span>
              </div>
              <div className="bg-gradient-to-br from-blue-600/20 to-indigo-700/20 p-4 flex items-center gap-4">
                <motion.span
                  animate={{ rotate: [0, -6, 6, -6, 0] }}
                  transition={{ duration: 0.6, delay: 0.7 }}
                  className="text-5xl select-none shrink-0"
                >
                  {buildingEmoji}
                </motion.span>
                <div className="flex-1 min-w-0">
                  <div className="text-white font-black text-lg leading-tight">{newBuildingUnlocked}</div>
                  <div className="text-blue-300 text-sm mt-1">✅ Added to your Money Kingdom</div>
                  <div className="text-blue-400 text-xs mt-0.5">Visit the Kingdom Map to see it!</div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Rewards (XP + Coins) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
            className="bg-white/10 rounded-2xl border border-white/20 overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-white/10">
              <div className="text-purple-200 text-xs font-semibold uppercase tracking-wide">
                {isCorrect ? "🎁 Rewards Earned" : "📖 XP for Trying"}
              </div>
            </div>
            <div className="p-4">
              <div className="flex gap-3 flex-wrap">
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.3 }}
                  className={`flex items-center gap-2 rounded-2xl px-4 py-3 ${
                    isCorrect ? "bg-yellow-400/20 border border-yellow-400/30" : "bg-white/10 border border-white/10"
                  }`}
                >
                  <span className="text-2xl select-none">✨</span>
                  <div>
                    <div className={`font-black text-2xl ${isCorrect ? "text-yellow-300" : "text-purple-300"}`}>+{xpGained}</div>
                    <div className="text-xs text-purple-300">XP</div>
                  </div>
                </motion.div>

                {coinsGained > 0 && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.4 }}
                    className="flex items-center gap-2 bg-amber-400/20 border border-amber-400/30 rounded-2xl px-4 py-3"
                  >
                    <span className="text-2xl select-none">🪙</span>
                    <div>
                      <div className="font-black text-2xl text-amber-300">+{coinsGained}</div>
                      <div className="text-xs text-purple-300">Coins</div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Running totals */}
              <div className="mt-3 pt-3 border-t border-white/10 flex gap-4 text-sm flex-wrap">
                <span><span className="text-purple-400">XP </span><span className="text-white font-bold">{player.xp}</span></span>
                <span><span className="text-purple-400">Coins </span><span className="text-white font-bold">{player.coins}</span></span>
                <span><span className="text-purple-400">Level </span><span className="text-white font-bold">{player.level}</span></span>
              </div>
            </div>
          </motion.div>

          {/* Progress toward next world unlock */}
          {nextWorld && progressPct !== null && xpToNextWorld !== null && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.44 }}
              className="bg-white/8 rounded-2xl p-4 border border-white/15"
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-purple-200 text-xs font-semibold">
                  🗺️ Next world unlock
                </div>
                <div className="text-purple-300 text-xs">{xpToNextWorld} XP to go</div>
              </div>
              <div className="flex items-center gap-2 mb-1.5">
                <div className="flex-1 h-2.5 bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.8, ease: "easeOut", delay: 0.6 }}
                    className="h-full bg-gradient-to-r from-purple-400 to-violet-500 rounded-full"
                  />
                </div>
                <div className="text-purple-300 text-xs font-bold w-8 text-right">{progressPct}%</div>
              </div>
              <div className="text-purple-400 text-xs">{nextWorld.icon} {nextWorld.name} unlocks at {nextWorld.xp} XP</div>
            </motion.div>
          )}

          {/* Boss battle teaser */}
          {showBossTeaser && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-rose-500/15 border border-rose-400/30 rounded-2xl p-4"
            >
              <div className="flex items-center gap-3">
                <motion.span
                  animate={{ scale: [1, 1.1, 1], rotate: [-3, 3, -3] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-3xl select-none shrink-0"
                >
                  👾
                </motion.span>
                <div>
                  <div className="text-rose-200 font-black text-sm">⚠️ Boss Battle Approaching!</div>
                  <div className="text-rose-300 text-xs mt-0.5 leading-snug">
                    The Impulse Monster is targeting Budget Village! Complete&nbsp;
                    <span className="font-bold">{BOSS_THRESHOLD - bvDone} more quest{BOSS_THRESHOLD - bvDone !== 1 ? "s" : ""}</span>&nbsp;
                    to unlock the battle and defend your kingdom.
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Your Answer */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.34 }}
            className="bg-white/10 rounded-2xl p-4 border border-white/20"
          >
            <div className="text-purple-300 text-xs font-semibold mb-2 uppercase tracking-wide">Your Answer</div>
            <p className={`font-medium text-sm leading-snug ${isCorrect ? "text-green-200" : "text-orange-200"}`}>
              {isCorrect ? "✅" : "❌"} {quest.options.find((o) => o.id === selectedOptionId)?.text ?? ""}
            </p>
          </motion.div>

          {/* Correct Answer (if wrong) */}
          {!isCorrect && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-green-500/15 rounded-2xl p-4 border border-green-400/30"
            >
              <div className="text-green-300 text-xs font-semibold mb-2 uppercase tracking-wide">✅ Best Answer</div>
              <p className="text-white text-sm font-medium leading-snug">
                {quest.options.find((o) => o.isCorrect)?.text}
              </p>
            </motion.div>
          )}

          {/* Explanation */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.44 }}
            className="bg-yellow-400/10 rounded-2xl p-4 border border-yellow-400/20"
          >
            <div className="text-yellow-300 text-xs font-semibold mb-2 uppercase tracking-wide">💡 Why?</div>
            <p className="text-white text-sm leading-relaxed">
              {player.ageBand === "10-13" && quest.simpleExplanation
                ? quest.simpleExplanation
                : quest.explanation}
            </p>
          </motion.div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.52 }}
              onClick={handleNextQuest}
              className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-lg text-purple-900 shadow-lg active:scale-95 transition-all min-touch"
            >
              ⚔️ Next Quest
            </motion.button>
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.57 }}
              onClick={backToKingdom}
              className="w-full py-3 bg-white/10 rounded-2xl font-bold text-white border border-white/20 active:bg-white/20 transition-all min-touch"
            >
              🗺️ Back to Kingdom Map
            </motion.button>
          </div>

        </div>
      </div>
    </div>
  );
}
