import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { turnTypeForTurn } from "../data/kingdomEvents";
import { KingdomScene } from "../components/KingdomScene";
import { LedgerPanel } from "../components/LedgerPanel";
import { HowToPlayGuide } from "../components/HowToPlayGuide";
import { SoundMenuButton } from "../components/SoundMenuButton";
import { guideSeen } from "../data/howToPlay";
import { getStoryProgressByTheme } from "../data/ageContent";
import { AGE_BANDS, getAgeBandMeta } from "../data/avatars";
import type { AgeBand } from "../data/avatars";
import { CAMEO_COUNT, CAMEO_CHARACTERS } from "../data/characters";
import { ImpulseMonsterPanel } from "../components/ImpulseMonsterPanel";
import { getRoyalAdvisor } from "../data/royalAdvisor";
import { track } from "../services/telemetry";
import { impulseScoreToVisuals } from "../data/impulseMonster";
// Phase 4 — collection / wardrobe entry points + reward overlay.
import { getAdvisor } from "../data/advisors";
import { getCosmetic } from "../data/cosmetics";
import { getCondition } from "../data/economicConditions";
// Task #42 — Weekly Royal Briefing chip + reveal wiring.
import {
  getIsoWeekKey,
  getWeeklyTheme,
  formatIsoWeekLabel,
} from "../data/weeklyThemes";
import { WEEKLY_BRIEFING_ENABLED } from "../config/designRules";
import { AdvisorPackReveal } from "../components/AdvisorPackReveal";
import { NewsScrollReveal } from "../components/NewsScrollReveal";
import { CosmeticChestReveal } from "../components/CosmeticChestReveal";
// v3 Task B — Mission pill + passive income summary.
import { MissionModal } from "../components/MissionModal";
import { TOTAL_ADVISORS } from "../data/advisors";
import { KINGDOM_BUILDINGS, getBuilding } from "../data/kingdomBuildings";
import { KingdomSovereignBadge } from "../components/KingdomSovereignBadge";

const TURN_TYPE_LABEL: Record<string, { label: string; emoji: string; sub: string }> = {
  personal: { label: "Personal Money Decision", emoji: "👤", sub: "Save • Spend • Borrow" },
  business: { label: "Business Decision", emoji: "🏪", sub: "Run your shop or side hustle" },
  world: { label: "World Event", emoji: "🌍", sub: "Something is happening in the realm" },
  investment: { label: "Investment Decision", emoji: "📈", sub: "Markets, funds, and assets" },
  macro: { label: "Macro Shock Event", emoji: "⚡", sub: "Big-picture economy moves" },
};

// Compact label for the per-theme story-coverage breakdown row.
const THEME_SHORT_LABEL: Record<string, string> = {
  personal: "Personal",
  business: "Business",
  world: "World",
  investment: "Investing",
  macro: "Macro",
};

export function KingdomDashboardScreen() {
  const {
    state,
    navigateTo,
    startNextTurn,
    startCashflowQuest,
    getLevelName,
    setAgeBand,
    resetKingdom,
    isStoryComplete,
    storyProgress,
    advisorsMet,
    dismissImpulseEvent,
    dismissPendingReward,
    maybeFireWeeklyBriefing,
  } = useGame();
  // Task #42 — fire (or no-op) the Weekly Royal Briefing on every dashboard
  // mount. The action itself is idempotent per ISO week per save.
  // Revision 6: not before the first Main Story turn, so a new player is not met
  // by another pop-up straight after the tutorial.
  const firstTurnDone = state.player.turn > 0;
  useEffect(() => {
    if (!WEEKLY_BRIEFING_ENABLED || !firstTurnDone) return;
    maybeFireWeeklyBriefing();
  }, [maybeFireWeeklyBriefing, firstTurnDone]);
  const { player } = state;
  // Task #42 — surface the current week's amplified-buildings chip once the
  // briefing has actually fired (so the chip can't spoil the reveal that's
  // about to mount). The theme itself is deterministic per ISO week.
  const currentIsoWeek = WEEKLY_BRIEFING_ENABLED ? getIsoWeekKey() : null;
  // Resolve the FIRED theme (after collision-avoid rotation) so the chip,
  // the per-turn passive boost, and the reveal all agree even on weeks
  // where two consecutive hashes collide. Hidden until the reveal has
  // actually fired this week.
  const firedWeeklyTheme =
    currentIsoWeek &&
    player.lastWeeklyBriefingIsoWeek === currentIsoWeek &&
    player.lastWeeklyBriefingThemeId
      ? getWeeklyTheme(player.lastWeeklyBriefingThemeId) ?? null
      : null;
  const weeklyChipLabel = firedWeeklyTheme?.amplifierLabel ?? null;
  const stats = player.stats;
  // Task #26 — resolve the player's chosen Royal Advisor so the dashboard's
  // impulse panel + Settings row both render Magnus or Maeve correctly.
  const advisor = getRoyalAdvisor(player.royalAdvisorId);
  // Mode picker visibility — the small Switch button toggles it open.
  const [showModePicker, setShowModePicker] = useState(false);
  // Post-pilot revision 3: one-minute "How to play" guide, shown once and on request.
  const [guideOpen, setGuideOpen] = useState<boolean>(() => !guideSeen());
  const [guidePage, setGuidePage] = useState(0);
  // The automatic first showing is brief (page 1, one tap to play); the ❓ opens it in full.
  const [guideBrief, setGuideBrief] = useState<boolean>(() => !guideSeen());
  const openGuide = (page: number) => {
    setGuideBrief(false);
    setGuidePage(page);
    setGuideOpen(true);
  };
  // Story-coverage breakdown disclosure — collapsed by default so the
  // dashboard stays scannable; the pill itself is the affordance.
  const [showStoryCoverage, setShowStoryCoverage] = useState(false);
  // Recompute only when the seen-event set actually changes.
  const themeProgress = useMemo(
    () => getStoryProgressByTheme(player.seenEventIds),
    [player.seenEventIds]
  );
  // Reset-confirmation visibility — keeps the destructive action one tap away
  // from a clear "Yes, reset" / "Cancel" choice rather than a browser prompt.
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  // v3 Task B — Mission modal visibility, opened from the Mission pill.
  const [showMissionModal, setShowMissionModal] = useState(false);
  // Long-arc counters surfaced in the pill + modal. `buildingsBuilt` counts
  // distinct buildings the player owns at any tier (not total tiers
  // purchased), so the headline "X / 8" reads as discovery progress.
  const buildingsBuilt = Object.keys(player.ownedBuildings).length;
  const buildingsTotal = KINGDOM_BUILDINGS.length;
  const advisorsCollected = player.advisorsCollected.length;
  // Passive income line — only visible when the player owns at least one
  // income-bearing building tier and has just ticked a positive payout.
  const lastPassive = state.lastPassiveIncome;
  const hasPassiveIncome = lastPassive !== null && lastPassive.amount > 0;

  // Task #20 — the mascot is the source of truth. A new threshold event
  // (lastImpulseEvent.seq bump) lights an unread-dot badge + plays a brief
  // wobble; the player opens the explanation panel by tapping the mascot.
  // The dot auto-clears after ~6s so a swipe long-forgotten doesn't badge
  // forever. Opening the panel also clears it.
  const [impulsePanelOpen, setImpulsePanelOpen] = useState(false);
  const [hasUnreadImpulse, setHasUnreadImpulse] = useState(false);
  const [lastReaction, setLastReaction] = useState<
    null | { kind: "taunt" | "sulk"; line: string }
  >(null);
  const [wobbleKey, setWobbleKey] = useState(0);
  const lastSeenSeqRef = useRef<number>(-1);
  useEffect(() => {
    const evt = state.lastImpulseEvent;
    if (!evt) return;
    if (evt.seq <= lastSeenSeqRef.current) return;
    lastSeenSeqRef.current = evt.seq;
    setLastReaction({ kind: evt.kind, line: evt.line });
    setHasUnreadImpulse(true);
    setWobbleKey((k) => k + 1);
  }, [state.lastImpulseEvent]);
  // Auto-clear the unread dot ~6s after it lights, so it doesn't badge
  // forever if the player ignores it. Also clear `state.lastImpulseEvent`
  // on the context so a screen-remount can't replay a stale seq and
  // re-light the badge. The local `lastReaction` quote stays available
  // until the next bump replaces it (so opening the panel later still
  // shows the most recent line).
  useEffect(() => {
    if (!hasUnreadImpulse) return;
    const t = window.setTimeout(() => {
      setHasUnreadImpulse(false);
      dismissImpulseEvent();
    }, 6000);
    return () => window.clearTimeout(t);
  }, [hasUnreadImpulse, wobbleKey, dismissImpulseEvent]);
  const openImpulsePanel = () => {
    const visuals = impulseScoreToVisuals(player.impulseScore);
    track("impulse.panel.opened", {
      score: Math.round(player.impulseScore),
      mood: visuals.moodLabel,
      hadUnread: hasUnreadImpulse,
    });
    setImpulsePanelOpen(true);
    setHasUnreadImpulse(false);
    dismissImpulseEvent();
  };
  const IMPULSE_MOOD: Record<string, string> = { sleepy: "Sleepy", stirring: "Stirring", hungry: "Hungry", engorged: "Huge" };
  const impulseMood = IMPULSE_MOOD[impulseScoreToVisuals(player.impulseScore).moodLabel] ?? "Sleepy";
  const ageBandMeta = getAgeBandMeta(player.ageBand);
  // The intro panel showing "starting stats" copy is most relevant on turn 0
  // and stays as a compact reminder afterward.
  // Fund Arena unlock: after 3 completed Main Story turns OR Level 2.
  const fundArenaUnlocked = player.turn >= 3 || player.level >= 2;
  const nextTurnNumber = player.turn + 1;
  // Turns remaining in the current cycle of 5. At turn 0 we're 5 turns away;
  // right after a score (turn 5/10/15…) we're also 5 turns away from the next.
  const turnsRemainingInCycle = player.turn === 0 ? 5 : 5 - (player.turn % 5);
  const turnsToScore = turnsRemainingInCycle === 5 && player.turn > 0
    ? 5
    : turnsRemainingInCycle;
  const turnType = turnTypeForTurn(nextTurnNumber);
  const turnInfo = TURN_TYPE_LABEL[turnType];
  // Highlight which slot of the 5-turn cycle is happening *next* (0..4).
  const upcomingSlotIdx = (nextTurnNumber - 1) % 5; // 0..4
  // Slots completed in the current cycle (0..5). Turn 0 = 0 done.
  const completedInCycle = player.turn === 0
    ? 0
    : (player.turn % 5 === 0 ? 5 : player.turn % 5);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950">
      {/* Sticky header */}
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 py-3 sticky top-0 z-10 pt-safe">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-2xl border border-white/20 shrink-0 select-none">
                {player.avatar?.emoji ?? "🧙‍♂️"}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="text-white font-bold text-sm truncate">
                    {player.avatar?.name ?? "Hero"}
                  </div>
                  {/* Kingdom Sage badge — small chip awarded once the player
                      has experienced every unique main-story event. Cosmetic
                      only; no stat effects. */}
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
                <div className="text-purple-300 text-xs truncate whitespace-nowrap" title={getLevelName(player.level)}>
                  Lv.{player.level} • {getLevelName(player.level)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Revision 11: coins and XP in one compact pill, so the name has room. */}
              <div
                className="flex flex-col items-end leading-tight px-2 py-1 rounded-xl bg-black/25 border border-white/10 tabular-nums"
                aria-label={`${player.coins} coins, ${player.xp} XP`}
              >
                <span className="text-yellow-400 font-black text-xs">🪙 {player.coins}</span>
                <span className="text-cyan-300 font-black text-[11px]">✨ {player.xp} XP</span>
              </div>
              <button
                type="button"
                onClick={() => openGuide(0)}
                aria-label="How to play"
                title="How to play"
                className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-300/40 active:bg-amber-400/30 transition-colors flex items-center justify-center text-sm font-black text-amber-100 min-touch"
              >
                ?
              </button>
              <SoundMenuButton />
              {/* Task #26 — Settings entry. Header gear is the canonical
                  affordance for "swap Royal Advisor"; the Settings group
                  below also links here for discoverability. */}
              <button
                type="button"
                onClick={() => navigateTo("settings")}
                aria-label={`Open settings — current advisor ${advisor.name}`}
                className="w-9 h-9 rounded-full bg-white/10 border border-white/15 active:bg-white/20 transition-colors flex items-center justify-center text-base min-touch"
              >
                <span aria-hidden>⚙️</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="max-w-md mx-auto p-4 space-y-4 pb-safe">
        {/* Post-pilot revision 6: the Main Story comes first. The "Three Ways to Grow"
            and "Your Kingdom Goal" panels and the big title were removed (the guide and
            the tutorial's mission screen say the same); help is the ❓ in the header.
            Status chips follow the Main Story; the age-mode switch moved to Settings. */}
        {/* Main Story card (the primary path; "Best place to start") */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl overflow-hidden border-2 border-yellow-400/50 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-rose-500/10"
        >
          <div className="p-4">
            {/* Header: emoji + turn type info + "Best place to start" tag */}
            <div className="flex items-start gap-3 mb-3">
              <div className="text-3xl select-none shrink-0">{turnInfo.emoji}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="text-yellow-200 text-[11px] font-bold uppercase tracking-wider">
                    Main Story • Turn {nextTurnNumber}
                  </div>
                  {isStoryComplete ? (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-400/25 text-emerald-100 border border-emerald-300/40">
                      Complete
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-yellow-300/25 text-yellow-100 border border-yellow-300/40">
                      Best place to start
                    </span>
                  )}
                </div>
                <div className="text-white text-sm mt-0.5">
                  {turnInfo.label} — {turnInfo.sub}
                </div>
                {/* Story progress pill — shows lifetime progress through
                    the unique event pool. Hidden at zero so a brand-new
                    player isn't bombarded with metrics. The pill itself
                    toggles a per-theme "Story coverage" breakdown so the
                    player can see which theme they've under-explored. */}
                {storyProgress.seen > 0 && (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => setShowStoryCoverage((v) => !v)}
                      aria-expanded={showStoryCoverage}
                      aria-controls="story-coverage-panel"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-purple-100 border border-white/15 active:bg-white/15"
                    >
                      <span aria-hidden className="select-none">📜</span>
                      <span>
                        {storyProgress.seen} / {storyProgress.total} Main Story events played
                      </span>
                      <span
                        aria-hidden
                        className={`text-[9px] leading-none transition-transform ${showStoryCoverage ? "rotate-180" : ""}`}
                      >
                        ▾
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {showStoryCoverage && (
                        <motion.div
                          id="story-coverage-panel"
                          key="story-coverage"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-2 rounded-xl bg-black/25 border border-white/10 p-2.5">
                            <div className="text-purple-200 text-[10px] font-black uppercase tracking-wider mb-1.5">
                              Story coverage
                            </div>
                            <ul className="space-y-1">
                              {themeProgress.map((t) => {
                                const meta = TURN_TYPE_LABEL[t.turnType];
                                const complete = t.seen >= t.total && t.total > 0;
                                const pct = t.total === 0
                                  ? 0
                                  : Math.round((t.seen / t.total) * 100);
                                return (
                                  <li
                                    key={t.turnType}
                                    className="flex items-center gap-2"
                                  >
                                    <span
                                      aria-hidden
                                      className="text-sm select-none w-4 text-center"
                                    >
                                      {meta?.emoji ?? "•"}
                                    </span>
                                    <span className="text-purple-100 text-[11px] font-semibold w-16 shrink-0">
                                      {THEME_SHORT_LABEL[t.turnType]}
                                    </span>
                                    <div className="flex-1 h-1.5 bg-black/40 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full ${complete ? "bg-emerald-400/80" : "bg-yellow-300/70"}`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    <span
                                      className={`text-[11px] font-black tabular-nums w-10 text-right ${complete ? "text-emerald-200" : "text-purple-100"}`}
                                    >
                                      {t.seen}/{t.total}
                                    </span>
                                  </li>
                                );
                              })}
                            </ul>
                            <div className="text-purple-200/70 text-[10px] mt-1.5 leading-snug">
                              Themes with the lowest count are the next tales waiting to be heard.
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>
            {isStoryComplete ? (
              <>
                {/* Post-completion: primary action steers the player to the
                    Quest Arena so they practice what they learned; secondary
                    keeps Replay Stories one tap away. */}
                <button
                  onClick={() => navigateTo("kingdom")}
                  className="w-full py-3.5 rounded-xl font-black text-base text-purple-950 bg-gradient-to-r from-yellow-300 to-amber-400 shadow-lg active:scale-95 transition-transform min-touch"
                >
                  🗺️  Practice on the Quest Map
                </button>
                <button
                  onClick={startNextTurn}
                  className="w-full mt-2 py-3 rounded-xl font-bold text-sm text-white bg-white/10 border border-white/15 active:bg-white/20 min-touch"
                >
                  🔁  Replay stories
                </button>
                <div className="text-purple-100/80 text-[11px] text-center mt-2 leading-snug">
                  You've heard every tale. Take the lessons into the arena, or revisit favorites.
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={startNextTurn}
                  className="w-full py-3.5 rounded-xl font-black text-base text-purple-950 bg-gradient-to-r from-yellow-300 to-amber-400 shadow-lg active:scale-95 transition-transform min-touch"
                >
                  {player.turn === 0
                    ? "▶  Start Main Story"
                    : "▶  Continue Main Story"}
                </button>
                <div className="text-purple-100/80 text-[11px] text-center mt-2 leading-snug">
                  Guided adventure: make decisions, face events, and grow your kingdom.
                </div>
              </>
            )}
            {/* Post-pilot revision 5: the First Paycheck Story is now the first Main Story
                turn for ages 18–20, so its separate button was removed. */}
          </div>
        </motion.div>

        {/* Revision 11: one status box instead of three separate rows (turn cycle,
            mission pill, characters met) and the floating Impulse Monster. */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="grid grid-cols-4 gap-1.5 bg-white/5 rounded-2xl p-1.5 border border-white/10"
          aria-label="Your progress"
        >
          <div className="col-span-2 rounded-xl bg-black/20 px-2.5 py-2">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-purple-200 text-[10px] font-bold uppercase tracking-wider">Turn cycle</span>
              <span className="text-purple-300 text-[10px] whitespace-nowrap">
                {player.turn === 0
                  ? "5 to first review"
                  : turnsToScore === 1
                    ? "Review next turn!"
                    : `${turnsToScore} to review`}
              </span>
            </div>
            <div className="flex gap-1 mt-1.5">
              {[0, 1, 2, 3, 4].map((slot) => {
                // After a strategy score (turn 5/10/…), the cycle resets visually.
                const cycleHasReset = player.turn > 0 && player.turn % 5 === 0;
                const done = !cycleHasReset && slot < completedInCycle;
                const isCurrent = slot === upcomingSlotIdx;
                return (
                  <div
                    key={slot}
                    className={`flex-1 h-2 rounded-full ${
                      done
                        ? "bg-gradient-to-r from-yellow-400 to-amber-400"
                        : isCurrent
                          ? "bg-gradient-to-r from-cyan-400/70 to-blue-400/70"
                          : "bg-white/10"
                    }`}
                  />
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowMissionModal(true)}
            aria-label={`Mission: ${buildingsBuilt} of ${buildingsTotal} buildings built, ${advisorsCollected} of ${TOTAL_ADVISORS} Council Cards collected. Open mission.`}
            className="rounded-xl bg-amber-400/10 border border-amber-300/25 px-1 py-1.5 text-center active:bg-amber-400/20 min-touch"
          >
            <div className="text-amber-200 text-[10px] font-bold uppercase tracking-wider">Mission</div>
            <div className="text-amber-100 text-[11px] font-black tabular-nums leading-tight mt-0.5">
              🏗️ {buildingsBuilt}/{buildingsTotal}
            </div>
            <div className="text-amber-100 text-[11px] font-black tabular-nums leading-tight">
              🎴 {advisorsCollected}/{TOTAL_ADVISORS}
            </div>
          </button>
          <button
            type="button"
            onClick={openImpulsePanel}
            aria-label={`Impulse Monster: ${impulseMood}${hasUnreadImpulse ? ", new reaction" : ""}. It grows when you choose impulse buys. Tap for details.`}
            className="relative rounded-xl bg-fuchsia-500/10 border border-fuchsia-300/25 px-1 py-1.5 text-center active:bg-fuchsia-500/20 min-touch"
          >
            <motion.div
              key={wobbleKey}
              initial={wobbleKey ? { rotate: -12 } : false}
              animate={{ rotate: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 8 }}
              className="text-lg leading-none"
              aria-hidden
            >
              👾
            </motion.div>
            <div className="text-fuchsia-100 text-[10px] font-bold leading-tight mt-0.5 truncate">{impulseMood}</div>
            <div className="text-fuchsia-200/70 text-[9px] leading-tight">Impulse</div>
            {hasUnreadImpulse && (
              <span aria-hidden className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-400" />
            )}
          </button>
          <div
            className="col-span-4 flex items-center justify-between gap-2 rounded-xl bg-black/20 px-2.5 py-1.5"
            aria-label={`Characters met: ${advisorsMet.size} of ${CAMEO_COUNT}`}
            title="Recurring characters you meet in your decisions"
          >
            <span className="text-indigo-100 text-[11px] font-bold whitespace-nowrap">
              🎭 Characters met {advisorsMet.size}/{CAMEO_COUNT}
            </span>
            <span className="flex items-center gap-1">
              {CAMEO_CHARACTERS.map((c) => (
                <span
                  key={c.id}
                  aria-hidden
                  title={`${c.name}${advisorsMet.has(c.id) ? "" : " — not yet met"}`}
                  className={`text-sm leading-none ${advisorsMet.has(c.id) ? "opacity-100" : "opacity-25 grayscale"}`}
                >
                  {c.emoji}
                </span>
              ))}
            </span>
          </div>
        </motion.div>

        <HowToPlayGuide
          // Wait for any reward pop-up to close first, so only one window shows at a time.
          open={guideOpen && state.pendingRewards.length === 0 && !showMissionModal}
          startPage={guidePage}
          brief={guideBrief}
          ageBand={player.ageBand}
          onClose={() => setGuideOpen(false)}
        />

        {/* Task #42 — Weekly Royal Briefing amplifier chip. Renders only
            after the briefing has fired for the current ISO week so the
            chip cannot spoil the reveal. Cosmetic; the actual perk boost
            is applied inside `tickPassiveIncome`. */}
        {weeklyChipLabel && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center"
          >
            <div
              role="status"
              aria-label={`This week's Royal Briefing amplifier: ${weeklyChipLabel}`}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-yellow-400/15 border border-yellow-300/40 text-yellow-100 text-[11px] font-bold"
            >
              <span aria-hidden>⚡</span>
              <span>This Week: {weeklyChipLabel}</span>
              {currentIsoWeek && (
                <span aria-hidden className="text-yellow-200/60 font-normal">
                  · {formatIsoWeekLabel(currentIsoWeek)}
                </span>
              )}
            </div>
          </motion.div>
        )}

        {/* Task #37 — persistent Sovereign chip. Renders only once the
            player has crossed the all-T3 cap; the component returns null
            otherwise so the dashboard layout is unchanged for everyone
            still working toward it. Sits directly under the Mission pill
            so the milestone is the visual reward for filling the
            buildings counter. */}
        <div className="flex items-center justify-center">
          <KingdomSovereignBadge />
        </div>

        {/* v3 Task B — passive-income subline. Only renders on a turn where
            an owned building paid out. Refresh clears `lastPassiveIncome`
            so the line never lingers from a prior session. */}
        {hasPassiveIncome && lastPassive && (
          <motion.div
            key={`passive-${player.turn}`}
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="text-center text-yellow-200 text-[11px] font-bold"
            aria-live="polite"
          >
            <span aria-hidden>🪙</span> +{lastPassive.amount} coins from{" "}
            {lastPassive.sources
              .map((s) => {
                try {
                  return getBuilding(s.buildingId).name;
                } catch {
                  return s.buildingId;
                }
              })
              .join(", ")}
          </motion.div>
        )}

        {/* Phase 2 — Visceral Kingdom Scene + collapsible Ledger.
            Numeric stats now live behind the Ledger panel so the scene
            (treasury, cracks, peasant, garden, ship, sky, storm, banner,
            workshop) does the talking on the dashboard. */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="space-y-2"
        >
          <div className="flex items-center justify-between px-1">
            <div className="text-purple-200 text-xs font-bold uppercase tracking-wider">
              👑 Your Kingdom
            </div>
            <div className="text-purple-300 text-[10px]">
              The scene reflects your stats.
            </div>
          </div>
          <KingdomScene
            stats={stats}
            lastDeltas={state.lastTurnDeltas}
            lastDeltasSeq={state.lastTurnDeltasSeq}
            ownedBuildings={player.ownedBuildings}
            highlightBuildingId={state.lastBuildingPurchase?.buildingId ?? null}
            highlightSeq={state.lastBuildingPurchase?.seq ?? 0}
            equippedFlagEmoji={
              player.equippedCosmetics.flag
                ? getCosmetic(player.equippedCosmetics.flag)?.emoji
                : undefined
            }
            equippedBannerEmoji={
              player.equippedCosmetics.banner
                ? getCosmetic(player.equippedCosmetics.banner)?.emoji
                : undefined
            }
            equippedBadgeEmoji={
              player.equippedCosmetics.badge
                ? getCosmetic(player.equippedCosmetics.badge)?.emoji
                : undefined
            }
            equippedBuildingSkinEmoji={
              player.equippedCosmetics.buildingSkin
                ? getCosmetic(player.equippedCosmetics.buildingSkin)?.emoji
                : undefined
            }
          />
          <LedgerPanel stats={stats} recentDeltas={state.lastTurnDeltas ?? undefined} onExplain={() => openGuide(1)} />
        </motion.div>

        {/* Side menu: Quest Map + Fund Arena (the other two ways to grow) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-2"
        >
          <div className="text-purple-300 text-[11px] font-bold uppercase tracking-wider px-1 mt-1">
            Also Available
          </div>

          {/* Quest Map — always unlocked, free practice */}
          <button
            onClick={() => navigateTo("kingdom")}
            className="w-full text-left rounded-xl bg-white/10 border border-white/15 active:bg-white/20 transition-colors min-touch px-3.5 py-3 flex items-start gap-3"
          >
            <span className="text-2xl select-none shrink-0 leading-none mt-0.5">🗺️</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-white font-bold text-sm">Quest Map</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                  Free practice
                </span>
              </div>
              <div className="text-purple-200/85 text-[11px] mt-0.5 leading-snug">
                Choose extra quests to earn XP, coins, badges, and upgrades.
              </div>
            </div>
            <span className="text-purple-300 text-[10px] shrink-0 self-center bg-black/20 rounded-full px-2 py-0.5">
              {player.completedQuestIds.length} done
            </span>
          </button>

          {/* Fund Arena — locked until 3 Main Story turns OR Level 2 */}
          <button
            onClick={() => fundArenaUnlocked && navigateTo("fundManager")}
            disabled={!fundArenaUnlocked}
            aria-disabled={!fundArenaUnlocked}
            aria-label={
              fundArenaUnlocked
                ? "Fund Arena. Practice fake-money investing."
                : "Fund Arena, locked. Unlocks after 3 Main Story turns or Level 2."
            }
            className={`w-full text-left rounded-xl border min-touch px-3.5 py-3 flex items-start gap-3 transition-colors ${
              fundArenaUnlocked
                ? "bg-white/10 border-white/15 active:bg-white/20"
                : "bg-white/5 border-white/10 opacity-70 cursor-not-allowed"
            }`}
          >
            <span className="text-2xl select-none shrink-0 leading-none mt-0.5">
              {fundArenaUnlocked ? "💼" : "🔒"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`font-bold text-sm ${fundArenaUnlocked ? "text-white" : "text-white/70"}`}>
                  Fund Arena
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-200 border border-cyan-300/30">
                  Sandbox
                </span>
              </div>
              <div className="text-purple-200/85 text-[11px] mt-0.5 leading-snug">
                {fundArenaUnlocked
                  ? "Practice fake-money investing, risk, and diversification."
                  : "Unlocks after 3 Main Story turns or Level 2."}
              </div>
            </div>
          </button>
          {/* Post-pilot revision 4: the "Play" and "Quests" tiles duplicated Start Main
              Story and the Quest Map card, so they were removed. The coin features are
              grouped as optional, each with one line on what it does. */}
          <div className="pt-1">
            <div className="text-purple-200 text-[10px] font-black uppercase tracking-wider mb-1.5 px-1">
              Optional extras
            </div>
            <div className="space-y-2">
              {[
                {
                  key: "journal",
                  icon: "📔",
                  label: "Kingdom Journal",
                  count: `${player.journal.length} ${player.journal.length === 1 ? "entry" : "entries"}`,
                  text: "Your own takeaways, written after the First Paycheck Story and each Strategy Review.",
                  go: () => navigateTo("journal"),
                },
                {
                  key: "build",
                  icon: "🏗️",
                  label: "Build & Earn",
                  count: `${Object.keys(player.ownedBuildings).length}/8 built`,
                  text: "Spend coins on buildings that earn coins over time.",
                  go: () => navigateTo("buildKingdom"),
                },
                {
                  key: "advisors",
                  icon: "🎴",
                  label: "Council Cards",
                  count: `${player.advisorsCollected.length}/12`,
                  text: "Collect Council Cards from Card Packs. Each gives a small bonus to XP, coins or a stat.",
                  go: () => navigateTo("advisorCollection"),
                },
                {
                  key: "wardrobe",
                  icon: "👑",
                  label: "Wardrobe",
                  count: `${player.cosmeticsOwned.length} owned`,
                  text: "Outfits and flags for your kingdom. Looks only.",
                  go: () => navigateTo("wardrobe"),
                },
              ].map((f) => (
                <button
                  key={f.key}
                  onClick={f.go}
                  className="w-full rounded-xl bg-white/8 border border-white/12 active:bg-white/15 transition-colors min-touch px-3 py-2.5 flex items-center gap-3 text-left"
                >
                  <span className="text-xl select-none shrink-0" aria-hidden>{f.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-white/90 font-bold text-[13px]">{f.label}</span>
                      <span className="text-purple-300 text-[10px]">{f.count}</span>
                    </div>
                    <div className="text-purple-200/85 text-[11px] leading-snug">{f.text}</div>
                  </div>
                  <span className="text-purple-300 text-sm shrink-0" aria-hidden>›</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Settings: Reset Kingdom — wipes the saved game and returns the
            player to onboarding. Hidden behind a confirmation step because
            it's destructive and irreversible. */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="pt-4 mt-2 border-t border-white/5"
        >
          <div className="text-purple-300 text-[11px] font-bold uppercase tracking-wider px-1 mb-2">
            Settings
          </div>
          {/* Mode badge + Switch — shows the player's current age mode and lets
              them swap between Explorer / Builder / Analyst to experience how
              content (Main Story events + Quest Map quests) tailors per band.
              The whole row is a button so the entire chip is tappable, and the
              right-side label shows "Switch ▾" / "Close ▴" for clarity. */}
          {ageBandMeta && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.015 }}
              className="rounded-xl bg-white/5 border border-white/10 overflow-hidden mb-2"
            >
              <button
                type="button"
                onClick={() => setShowModePicker((s) => !s)}
                aria-expanded={showModePicker}
                aria-label={
                  showModePicker
                    ? `Close age group picker (current: ages ${ageBandMeta.label})`
                    : `Change age group (current: ages ${ageBandMeta.label})`
                }
                className="w-full flex items-center gap-2 px-3 py-2 text-left active:bg-white/5"
              >
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${ageBandMeta.modeBadgeClass}`}
                >
                  <span className="select-none">{ageBandMeta.modeIcon}</span>
                  <span>Age group: {ageBandMeta.label}</span>
                  <span className="opacity-70 font-normal">· {ageBandMeta.modeName.replace(" Mode", "")}</span>
                </div>
                <span className="ml-auto inline-flex items-center gap-0.5 text-[11px] font-bold text-white/90 px-2 py-1 rounded-md bg-white/10 border border-white/15">
                  {showModePicker ? "Close" : "Change"}
                  <span aria-hidden="true">{showModePicker ? "▴" : "▾"}</span>
                </span>
              </button>
              <AnimatePresence initial={false}>
                {showModePicker && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-2 grid grid-cols-3 gap-1.5">
                      {AGE_BANDS.map((band) => {
                        const active = band.id === player.ageBand;
                        return (
                          <button
                            key={band.id}
                            onClick={() => {
                              setAgeBand(band.id as AgeBand);
                              setShowModePicker(false);
                            }}
                            className={`text-left rounded-lg p-2 border transition-colors ${
                              active
                                ? "bg-white/15 border-white/30"
                                : "bg-white/5 border-white/10 active:bg-white/10"
                            }`}
                            aria-pressed={active}
                          >
                            <div className="flex items-center gap-1 text-xs font-bold text-white">
                              <span className="select-none">{band.modeIcon}</span>
                              <span className="truncate">Ages {band.label}</span>
                            </div>
                            <div className="text-[10px] text-purple-300 mt-0.5">{band.modeName.replace(" Mode", "")}</div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-1.5 text-[10px] text-purple-200/80 italic">
                      Stories and questions are written for each age group. Your kingdom and progress stay the same.
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
          {!showResetConfirm ? (
            <div className="space-y-2">
              {/* Task #26 — Royal Advisor swap entry point. Lives in the
                  Settings group (not the header) so the dashboard chrome
                  stays calm; the icon and label make the affordance clear. */}
              <button
                onClick={() => navigateTo("settings")}
                className="w-full text-left rounded-xl bg-white/5 border border-white/10 active:bg-white/10 transition-colors min-touch px-3.5 py-3 flex items-center gap-3"
                aria-label="Open settings to change Royal Advisor"
              >
                <span className="text-xl select-none shrink-0">⚙️</span>
                <div className="min-w-0 flex-1">
                  <div className="text-white/90 font-bold text-sm">
                    Royal Advisor · {advisor.name}
                  </div>
                  <div className="text-purple-200/75 text-[11px] mt-0.5">
                    Swap your guide between Magnus and Maeve.
                  </div>
                </div>
                <span className="text-base select-none shrink-0" aria-hidden>
                  {advisor.portraitEmoji}
                </span>
              </button>
              <button
                onClick={() => setShowResetConfirm(true)}
                className="w-full text-left rounded-xl bg-white/5 border border-white/10 active:bg-white/10 transition-colors min-touch px-3.5 py-3 flex items-center gap-3"
              >
                <span className="text-xl select-none shrink-0">🔄</span>
                <div className="min-w-0 flex-1">
                  <div className="text-white/90 font-bold text-sm">Reset Kingdom</div>
                  <div className="text-purple-200/75 text-[11px] mt-0.5">
                    Start over from scratch — pick a new character and age group.
                  </div>
                </div>
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/40 p-3.5">
              <div className="flex items-start gap-2 mb-3">
                <span className="text-xl select-none shrink-0 mt-0.5">⚠️</span>
                <div className="min-w-0">
                  <div className="text-rose-100 font-bold text-sm">Reset your kingdom?</div>
                  <div className="text-rose-100/85 text-[11px] mt-0.5 leading-snug">
                    This will erase your level, XP, coins, stats, completed quests,
                    and unlocked buildings. This cannot be undone.
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 rounded-lg bg-white/10 border border-white/15 text-white text-sm font-bold py-2.5 min-touch active:bg-white/20"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowResetConfirm(false);
                    resetKingdom();
                  }}
                  className="flex-1 rounded-lg bg-rose-500 text-white text-sm font-black py-2.5 min-touch active:bg-rose-600"
                >
                  Yes, reset
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      <AnimatePresence>
        {impulsePanelOpen && (
          <ImpulseMonsterPanel
            key="impulse-panel"
            score={player.impulseScore}
            band={player.ageBand ?? "14-17"}
            lastReaction={lastReaction}
            advisor={advisor}
            onClose={() => setImpulsePanelOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Phase 4 — pending reward overlay. Renders the head of the queue
          (advisor pack / news scroll / cosmetic chest) and consumes it on
          dismiss so the next reward (if any) takes its place. */}
      {(() => {
        const head = state.pendingRewards[0];
        if (!head) return null;
        const band = player.ageBand ?? "14-17";
        if (head.kind === "advisorPack") {
          const award = getAdvisor(head.advisorId);
          if (!award) return null;
          return (
            <AdvisorPackReveal
              award={award}
              isDuplicate={head.isDuplicate}
              ageBand={band}
              ownedCount={head.ownedCount}
              startOpened={head.opened === true}
              onClose={dismissPendingReward}
            />
          );
        }
        if (head.kind === "newsScroll") {
          const cond = getCondition(head.conditionId);
          if (!cond) return null;
          return (
            <NewsScrollReveal
              condition={cond}
              headline={head.headline}
              biasedCardCount={head.biasedCardCount}
              onClose={dismissPendingReward}
            />
          );
        }
        if (head.kind === "weeklyBriefing") {
          const cond = getCondition(head.conditionId);
          if (!cond) return null;
          return (
            <NewsScrollReveal
              variant="weekly"
              condition={cond}
              headline={head.headline}
              biasedCardCount={head.biasedCardCount}
              weekLabel={head.weekLabel}
              amplifierText={head.amplifierText}
              onClose={dismissPendingReward}
            />
          );
        }
        const item = getCosmetic(head.itemId);
        if (!item) return null;
        return (
          <CosmeticChestReveal
            item={item}
            isDuplicate={head.isDuplicate}
            ownedCount={head.ownedCount}
            onClose={dismissPendingReward}
          />
        );
      })()}

      {/* v3 Task B — Mission modal overlay. */}
      {showMissionModal && (
        <MissionModal
          buildingsBuilt={buildingsBuilt}
          buildingsTotal={buildingsTotal}
          advisorsCollected={advisorsCollected}
          advisorsTotal={TOTAL_ADVISORS}
          hasPassiveIncome={hasPassiveIncome}
          lastPassiveAmount={lastPassive?.amount ?? 0}
          onClose={() => setShowMissionModal(false)}
        />
      )}
    </div>
  );
}
