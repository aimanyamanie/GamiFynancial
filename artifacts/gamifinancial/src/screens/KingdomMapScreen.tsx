import { motion } from "framer-motion";
import { useGame, LEVEL_THRESHOLDS, IMPULSE_MONSTER_QUEST_THRESHOLD } from "../context/GameContext";
import { QUEST_WORLDS } from "../data/quests";
import type { QuestWorld } from "../data/quests";
import { getAgeBandMeta } from "../data/avatars";
import { QUEST_CONCEPTS } from "../data/ageContent";
import { ALLOCATION_CHALLENGES } from "../data/allocationChallenges";
import { adaptAllocationForAgeBand } from "../services/resourceAllocationEngine";
import { BOSSES, type BossId } from "../data/bosses";
import {
  BOSS_QUEST_THRESHOLD,
  INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD,
} from "../config/phase5Tuning";
import { prefersReducedMotion } from "../services/userPreferences";

// ── Building data ─────────────────────────────────────────────────────────────

const BUILDING_EMOJIS: Record<string, string> = {
  // Budget Village
  "Emergency Shield":         "🛡️",
  "Piggy Bank Cottage":       "🛖",
  "The Budget Bakery":        "🥐",
  "Needs & Wants Market":     "🛒",
  "Safety Net Station":       "🛡️",
  "Smart Shopper Shop":       "🛍️",
  "Goal Setter's Gazebo":     "🎯",
  "Pause & Reflect Pavilion": "⏸️",
  "Budget Blueprint Tower":   "📋",
  "Friendship Finance Hall":  "🤝",
  // Banking Bay
  "First Bank Branch":        "🏦",
  "Interest Income Inn":      "💹",
  "Debit Card Depot":         "💳",
  "Fee-Free Finance Fort":    "🏰",
  "Cyber Security Citadel":   "🔒",
  // Investment Island
  "Compound Castle":          "🏰",
  "Risk & Reward Tower":      "🏙️",
  "Diversification Dome":     "🏛️",
  "Early Start Observatory":  "🌅",
  "Index Fund Island":        "🗺️",
  "Steady Hands Stronghold":  "🤲",
  "Asset Mix Manor":          "⚖️",
  "Rule of 72 Research Lab":  "🔬",
  "Low-Fee Lighthouse":       "🔦",
  "DCA Strategy Station":     "📊",
  // Business Factory
  "Break-Even Bakery":        "🏭",
  "Growth Factory":           "📈",
  "Revenue Records Room":     "📒",
  "Pricing Lab":              "🧪",
  "Supply & Demand Docks":    "⚓",
  "Cost Control Center":      "🎛️",
  "Loyalty Lounge":           "👑",
  "Lemonade Stand":           "🍋",
  "Pricing Power Pavilion":   "💲",
  "Cash Flow Vault":          "💵",
  // Investor's Tower
  "Inflation Defense Tower":  "🌪️",
  "Bull Market Observatory":  "🔭",
  "Rebalance Roundtable":     "🔄",
  "Bear Market Bunker":       "🐻",
  "Liquidity Reserve Lodge":  "💧",
  "Risk Tolerance Tower":     "🎚️",
  "Retirement Rocket Base":   "🚀",
  "Rational Investor Room":   "🧠",
  "P/E Ratio Observatory":    "🔭",
  "Balance Sheet Boardroom":  "📋",
  "Margin Analysis Mansion":  "📊",
  "Financial Statements Fortress": "🏛️",
  "NPV Analysis Tower":       "🏗️",
  "IRR Strategy Suite":       "📈",
  "Sharpe Ratio Research Hub": "🔬",
  "Lifecycle Portfolio Lab":  "🧬",
  "Rebalance Workshop":       "⚖️",
  "Allocation Atelier":       "🎨",
  "Compounding Curve Conservatory": "📈",
  // Other age-aware buildings
  "Safety Vault":             "🔐",
  "Growth Greenhouse":        "🌱",
};

const WORLD_ZONE_ICONS: Record<QuestWorld, string> = {
  "Budget Village":     "🛖",
  "Banking Bay":        "🏦",
  "Investment Island":  "🏙️",
  "Business Factory":   "🏭",
  "Investor's Tower": "🏛️",
};

const LEVEL_NAMES = ["Savings Sprout", "Budget Builder", "Investment Explorer", "Money Master", "Finance Legend"];

// ── XP Bar ────────────────────────────────────────────────────────────────────

function XpBar({ xp, level }: { xp: number; level: number }) {
  const isMaxLevel = level >= LEVEL_THRESHOLDS.length;
  const levelStart = LEVEL_THRESHOLDS[level - 1] ?? 0;
  const levelEnd   = LEVEL_THRESHOLDS[level] ?? levelStart;
  const progress   = isMaxLevel ? 100 : Math.min(100, ((xp - levelStart) / (levelEnd - levelStart)) * 100);

  return (
    <div className="w-full">
      <div className="flex justify-between items-center text-xs text-purple-200 mb-1.5">
        <span className="font-bold">
          <span className="text-yellow-300">Lv.{level}</span>
          <span className="ml-1.5 text-purple-300">{LEVEL_NAMES[level - 1] ?? "Money Master"}</span>
        </span>
        {isMaxLevel ? (
          <span className="text-yellow-300 font-bold">★ MAX LEVEL ★</span>
        ) : (
          <span>{xp} / {levelEnd} XP</span>
        )}
      </div>
      <div className="h-3 bg-white/20 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="h-full bg-gradient-to-r from-yellow-400 to-amber-400 rounded-full"
        />
      </div>
      <div className="flex justify-between text-purple-400 mt-1" style={{ fontSize: "10px" }}>
        {LEVEL_THRESHOLDS.map((t, i) => (
          <span key={i} className={xp >= t ? "text-yellow-400 font-bold" : ""}>L{i + 1}</span>
        ))}
      </div>
    </div>
  );
}

// ── Building mini-card ────────────────────────────────────────────────────────

function BuildingCard({ name, unlocked }: { name: string; unlocked: boolean }) {
  const emoji = BUILDING_EMOJIS[name] ?? "🏗️";
  return (
    <div
      className={`flex flex-col items-center gap-1 rounded-xl border transition-all ${
        unlocked
          ? "bg-white/90 border-yellow-300 shadow-sm"
          : "bg-white/5 border-white/10 opacity-40"
      }`}
      style={{ minWidth: "56px", minHeight: "56px", padding: "8px 4px" }}
    >
      <span className="text-xl select-none" role="img" aria-label={name}>{unlocked ? emoji : "🔒"}</span>
      <span
        className={`text-center leading-tight font-medium ${unlocked ? "text-gray-700" : "text-white/30"}`}
        style={{ fontSize: "9px", maxWidth: "52px", wordBreak: "break-word" }}
      >
        {name}
      </span>
    </div>
  );
}

// ── World Zone Card ───────────────────────────────────────────────────────────

function WorldZoneCard({
  world,
  unlocked,
  done,
  total,
  unlockedBuildingNames,
  onStartQuest,
  index,
}: {
  world: typeof QUEST_WORLDS[0];
  unlocked: boolean;
  done: number;
  total: number;
  unlockedBuildingNames: string[];
  onStartQuest: () => void;
  index: number;
}) {
  // All buildings come from QUEST_CONCEPTS now (legacy migrated).
  const allBuildings = Array.from(
    new Set(
      QUEST_CONCEPTS
        .filter((c) => c.world === world.name && c.buildingUnlocked)
        .map((c) => c.buildingUnlocked as string)
    )
  );
  const progress = total > 0 ? (done / total) * 100 : 0;
  const allDone = done === total;
  const zoneIcon = WORLD_ZONE_ICONS[world.name as QuestWorld];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      className={`rounded-2xl overflow-hidden border-2 ${unlocked ? world.borderColor : "border-white/10"}`}
    >
      {/* Zone header */}
      <div className={`px-4 py-3 flex items-center justify-between ${
        unlocked ? `bg-gradient-to-r ${world.color} text-white` : "bg-white/5"
      }`}>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-2xl shrink-0 select-none">{zoneIcon}</span>
          <div className="min-w-0">
            <div className={`font-black text-sm truncate ${unlocked ? "text-white" : "text-white/30"}`}>
              {world.name}
            </div>
            <div className={`text-xs truncate ${unlocked ? "text-white/80" : "text-white/20"}`}>
              {world.description}
            </div>
          </div>
        </div>
        {!unlocked ? (
          <div className="text-right shrink-0 ml-2">
            <div className="text-xl select-none">🔒</div>
            <div className="text-white/40 text-xs">{world.xpRequired} XP</div>
          </div>
        ) : (
          <div className="text-right shrink-0 ml-2">
            <div className={`font-black text-sm ${allDone ? "text-white" : "text-white/80"}`}>
              {allDone ? "✅" : `${done}/${total}`}
            </div>
            <div className="text-white/70 text-xs">{allDone ? "Complete!" : "Quests"}</div>
          </div>
        )}
      </div>

      {/* Zone body */}
      {unlocked ? (
        <div className={`p-4 ${world.bgColor}`}>
          <div className="h-2 bg-black/10 rounded-full overflow-hidden mb-3">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.8, ease: "easeOut", delay: index * 0.07 }}
              className={`h-full bg-gradient-to-r ${world.color} rounded-full`}
            />
          </div>

          {allBuildings.length > 0 && (
            <div className="flex gap-2 flex-wrap mb-3">
              {allBuildings.map((name) => (
                <BuildingCard key={name} name={name} unlocked={unlockedBuildingNames.includes(name)} />
              ))}
            </div>
          )}

          {!allDone ? (
            <button
              onClick={onStartQuest}
              className={`w-full py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r ${world.color} active:opacity-80 transition-opacity min-touch`}
            >
              ⚔️ Start Next Quest →
            </button>
          ) : (
            <div className="text-center py-2.5 text-green-700 font-bold text-sm bg-green-100 rounded-xl">
              🏆 World Complete!
            </div>
          )}
        </div>
      ) : (
        <div className="px-4 py-3 bg-black/20">
          <div className="flex items-center gap-2 text-white/30 text-sm">
            <span className="text-base">🗝️</span>
            <span>Earn {world.xpRequired} XP to unlock this world</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ── Phase 5 — new boss roster card ────────────────────────────────────────────

function Phase5BossCard({
  bossId,
  unlocked,
  defeated,
  questsDoneInWorld,
  threshold,
  onStart,
}: {
  bossId: BossId;
  unlocked: boolean;
  defeated: boolean;
  questsDoneInWorld: number;
  threshold: number;
  onStart: () => void;
}) {
  const boss = BOSSES.find((b) => b.id === bossId);
  if (!boss) return null;
  const reduced = prefersReducedMotion();
  const remaining = Math.max(0, threshold - questsDoneInWorld);
  const gateLabel =
    bossId === "inflation-hydra"
      ? `Complete ${remaining} more quest${remaining === 1 ? "" : "s"} (any world) to unlock`
      : `Complete ${remaining} more ${boss.world} quest${remaining === 1 ? "" : "s"} to unlock`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.12 }}
      className="mt-3"
    >
      {unlocked ? (
        <button
          onClick={onStart}
          className={`w-full rounded-2xl overflow-hidden border-2 text-left transition-all active:opacity-90 ${
            defeated
              ? "border-emerald-400/50 bg-gradient-to-r from-emerald-900/40 to-teal-900/40"
              : "border-violet-400/60 bg-gradient-to-r from-violet-900/60 to-indigo-900/50"
          }`}
        >
          <div className="flex items-center gap-4 px-4 py-4">
            <motion.span
              animate={defeated || reduced ? {} : { scale: [1, 1.08, 1], rotate: [-3, 3, -3] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="text-4xl select-none shrink-0"
              aria-hidden
            >
              {defeated ? "✅" : boss.emoji}
            </motion.span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-white font-black text-base">{boss.name}</span>
                {!defeated ? (
                  <span className="text-xs font-bold bg-violet-500/40 text-violet-100 px-2 py-0.5 rounded-full border border-violet-400/30">
                    ⚔️ BOSS
                  </span>
                ) : (
                  <span className="text-xs font-bold bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-400/30">
                    ✅ DEFEATED
                  </span>
                )}
              </div>
              {!defeated && (
                <div className="flex gap-3 mt-2 text-xs text-amber-200">
                  <span>🏆 +{boss.rewardXp} XP</span>
                  <span>🪙 +{boss.rewardCoins}</span>
                </div>
              )}
            </div>
          </div>
        </button>
      ) : (
        <div className="w-full rounded-2xl border-2 border-white/10 bg-white/5 px-4 py-4 flex items-center gap-4 opacity-60">
          <span className="text-4xl select-none shrink-0" aria-hidden>🔒</span>
          <div className="flex-1 min-w-0">
            <div className="text-white/50 font-bold">Boss: {boss.name}</div>
            <div className="text-white/30 text-sm">{gateLabel}</div>
            <div className="flex gap-1 mt-2">
              {Array.from({ length: threshold }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 w-6 rounded-full ${idx < questsDoneInWorld ? "bg-violet-400" : "bg-white/20"}`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export function KingdomMapScreen() {
  const { state, navigateTo, startQuest, getWorldUnlocked, getNextQuest, getVisibleQuestCount, getLevelName, getBossUnlocked, isBossDefeated, startBossBattle, startBossEncounter, startAllocationChallenge } = useGame();
  const { player } = state;

  const completedInWorld = (worldName: string) => {
    // All quests live in QUEST_CONCEPTS now.
    const completedSet = new Set(player.completedQuestIds);
    return QUEST_CONCEPTS.filter(
      (c) => c.world === worldName && completedSet.has(c.id)
    ).length;
  };

  const modeMeta = getAgeBandMeta(player.ageBand);

  // Revision 15: same unlock rule as the kingdom screen (3 Main Story turns or Level 2).
  const fundManagerUnlocked =
    getWorldUnlocked("Investor's Tower") || player.turn >= 3 || player.level >= 2;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900">
      {/* Sticky header */}
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 py-3 sticky top-0 z-10 pt-safe">
        <div className="max-w-md mx-auto">
          <button
            onClick={() => navigateTo("dashboard")}
            className="text-purple-300 text-xs flex items-center gap-1 mb-2 min-touch -ml-1 px-1"
          >
            ← Kingdom
          </button>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-2xl border border-white/20 shrink-0 select-none">
                {player.avatar?.emoji ?? "🧙‍♂️"}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="text-white font-bold text-sm truncate">{player.avatar?.name ?? "Hero"}</div>
                  {player.kingdomSageEarned && (
                    <span
                      title="Kingdom Sage — completed every main-story event"
                      aria-label="Kingdom Sage badge"
                      className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-yellow-400/20 text-yellow-200 border border-yellow-300/40"
                    >
                      <span aria-hidden className="select-none">📜</span>
                      <span>Sage</span>
                    </span>
                  )}
                </div>
                <div className="text-purple-300 text-xs">{getLevelName(player.level)}</div>
                {modeMeta && (
                  <div className={`inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${modeMeta.modeBadgeClass}`}>
                    <span>{modeMeta.modeIcon}</span>
                    <span>Ages {modeMeta.label} · {modeMeta.modeName.replace(" Mode", "")}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-4 shrink-0">
              <div className="text-center">
                <div className="text-yellow-400 font-black text-base leading-none">🪙 {player.coins}</div>
                <div className="text-purple-300 text-xs mt-0.5">Coins</div>
              </div>
              <div className="text-center">
                <div className="text-cyan-300 font-black text-base leading-none">✨ {player.xp}</div>
                <div className="text-purple-300 text-xs mt-0.5">XP</div>
              </div>
            </div>
          </div>
          <XpBar xp={player.xp} level={player.level} />
        </div>
      </div>

      {/* Scrollable content */}
      <div className="max-w-md mx-auto p-4 space-y-4 pb-safe">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-center pt-1">
          <h1 className="text-white text-2xl font-black">🗺️ Quest Map</h1>
          <p className="text-purple-300 text-sm mt-1">Extra practice quests. Earn XP to unlock new worlds.</p>
        </motion.div>

        {QUEST_WORLDS.map((world, i) => {
          const unlocked = getWorldUnlocked(world.name);
          const done = completedInWorld(world.name);
          const total = getVisibleQuestCount(world.name as QuestWorld);
          const unlockedBuildingNames = player.unlockedBuildings
            .filter((b) => b.world === world.name)
            .map((b) => b.name);

          const bossUnlocked = getBossUnlocked("impulse-monster");
          const bossDefeated = isBossDefeated("impulse-monster");
          const bvDone = completedInWorld("Budget Village");

          // Phase 5 — new boss roster card, anchored to the boss's home world.
          const phase5Boss = BOSSES.find((b) => b.world === world.name);

          return (
            <div key={world.name}>
              <WorldZoneCard
                world={world}
                unlocked={unlocked}
                done={done}
                total={total}
                unlockedBuildingNames={unlockedBuildingNames}
                onStartQuest={() => {
                  const next = getNextQuest(world.name);
                  if (next) startQuest(next);
                }}
                index={i}
              />

              {/* Boss Battle card — shown between Budget Village and Banking Bay */}
              {world.name === "Budget Village" && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="mt-4"
                >
                  {bossUnlocked ? (
                    <button
                      onClick={() => startBossBattle("impulse-monster")}
                      className={`w-full rounded-2xl overflow-hidden border-2 text-left transition-all active:opacity-90 ${
                        bossDefeated
                          ? "border-green-400/50 bg-gradient-to-r from-green-900/40 to-emerald-900/40"
                          : "border-rose-400/60 bg-gradient-to-r from-rose-900/60 to-orange-900/50"
                      }`}
                    >
                      <div className={`flex items-center gap-4 px-4 py-4 ${bossDefeated ? "" : ""}`}>
                        <motion.span
                          animate={bossDefeated ? {} : { scale: [1, 1.1, 1], rotate: [-3, 3, -3] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="text-4xl select-none shrink-0"
                        >
                          {bossDefeated ? "✅" : "👾"}
                        </motion.span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-white font-black text-base">Impulse Monster</span>
                            {!bossDefeated && (
                              <span className="text-xs font-bold bg-rose-500/40 text-rose-200 px-2 py-0.5 rounded-full border border-rose-400/30">
                                ⚠️ BOSS BATTLE
                              </span>
                            )}
                            {bossDefeated && (
                              <span className="text-xs font-bold bg-green-500/30 text-green-200 px-2 py-0.5 rounded-full border border-green-400/30">
                                ✅ DEFEATED
                              </span>
                            )}
                          </div>
                          <p className="text-sm mt-0.5 leading-snug">
                            {bossDefeated
                              ? <span className="text-green-300">You defended Budget Village! Replay anytime.</span>
                              : <span className="text-rose-200">Attacking Budget Village! Defend it with smart choices →</span>
                            }
                          </p>
                          {!bossDefeated && (
                            <div className="flex gap-3 mt-2 text-xs text-orange-200">
                              <span>🏆 +50 XP</span>
                              <span>🪙 +30 Coins</span>
                              <span>🛡️ Emergency Shield</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  ) : (
                    <div className="w-full rounded-2xl border-2 border-white/10 bg-white/5 px-4 py-4 flex items-center gap-4 opacity-60">
                      <span className="text-4xl select-none shrink-0">🔒</span>
                      <div>
                        <div className="text-white/50 font-bold">Boss Battle: Impulse Monster</div>
                        <div className="text-white/30 text-sm">
                          Complete {IMPULSE_MONSTER_QUEST_THRESHOLD - bvDone} more Budget Village quest{(IMPULSE_MONSTER_QUEST_THRESHOLD - bvDone) !== 1 ? "s" : ""} to unlock
                        </div>
                        <div className="flex gap-1 mt-2">
                          {Array.from({ length: IMPULSE_MONSTER_QUEST_THRESHOLD }).map((_, idx) => (
                            <div
                              key={idx}
                              className={`h-1.5 w-6 rounded-full ${idx < bvDone ? "bg-yellow-400" : "bg-white/20"}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Phase 5 — new boss roster card, anchored to this world */}
              {phase5Boss && (
                <Phase5BossCard
                  bossId={phase5Boss.id}
                  unlocked={getBossUnlocked(phase5Boss.id)}
                  defeated={isBossDefeated(phase5Boss.id)}
                  questsDoneInWorld={
                    phase5Boss.id === "inflation-hydra"
                      ? player.completedQuestIds.length
                      : completedInWorld(phase5Boss.world)
                  }
                  threshold={
                    phase5Boss.id === "inflation-hydra"
                      ? INFLATION_HYDRA_TOTAL_QUEST_THRESHOLD
                      : BOSS_QUEST_THRESHOLD
                  }
                  onStart={() => startBossEncounter(phase5Boss.id)}
                />
              )}
            </div>
          );
        })}

        {/* Allocation Challenges */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl overflow-hidden border-2 border-amber-400/40"
        >
          <div className="px-4 py-3 bg-gradient-to-r from-amber-600/40 to-yellow-600/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl select-none">🧮</span>
              <div>
                <div className="text-white font-black text-sm">Resource Challenges</div>
                <div className="text-amber-200/80 text-xs">Allocate budgets wisely</div>
              </div>
            </div>
            <span className="bg-amber-500/30 border border-amber-400/30 rounded-full px-2 py-0.5 text-amber-200 text-[10px] font-bold">
              NEW
            </span>
          </div>
          <div className="p-3 bg-amber-900/20 space-y-2">
            {ALLOCATION_CHALLENGES.map((challenge) => {
              const ageBand = player.ageBand ?? "14-17";
              const adapted = adaptAllocationForAgeBand(challenge, ageBand);
              return (
                <button
                  key={challenge.id}
                  onClick={() => startAllocationChallenge(challenge.id)}
                  className="w-full text-left bg-white/8 hover:bg-white/12 active:bg-white/15 border border-white/15 rounded-xl p-3 transition-colors min-touch"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="text-white font-bold text-sm truncate">{adapted.prompt.slice(0, 50)}...</div>
                      <div className="flex gap-2 mt-1 text-xs text-amber-200/70">
                        <span>🪙 Budget: {adapted.budget}</span>
                        <span>✨ +{adapted.xpReward} XP</span>
                      </div>
                    </div>
                    <span className="text-purple-300 text-lg shrink-0 ml-2">→</span>
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Fund Arena entry */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <button
            onClick={() => navigateTo("fundManager")}
            disabled={!fundManagerUnlocked}
            className={`w-full py-4 rounded-2xl font-black text-lg transition-all min-touch ${
              fundManagerUnlocked
                ? "bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-lg active:opacity-90"
                : "bg-white/5 text-white/25 cursor-not-allowed border border-white/10"
            }`}
          >
            {fundManagerUnlocked
              ? "💼 Enter Fund Arena"
              : "🔒 Fund Arena — unlocks after 3 Main Story turns or Level 2"}
          </button>
        </motion.div>

        {/* Kingdom stats */}
        <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
          <div className="text-purple-300 text-xs font-semibold text-center mb-3 uppercase tracking-wide">
            Kingdom Progress
          </div>
          <div className="flex justify-around text-center">
            <div>
              <div className="text-white font-black text-xl">{player.completedQuestIds.length}</div>
              <div className="text-purple-400 text-xs">Quests Done</div>
            </div>
            <div className="w-px bg-white/10" />
            <div>
              <div className="text-white font-black text-xl">{player.unlockedBuildings.length}</div>
              <div className="text-purple-400 text-xs">Buildings</div>
            </div>
            <div className="w-px bg-white/10" />
            <div>
              <div className="text-white font-black text-xl">{player.level}</div>
              <div className="text-purple-400 text-xs">Level</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
