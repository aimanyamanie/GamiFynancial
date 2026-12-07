import { useEffect } from "react";
import { motion } from "framer-motion";
import { STORY_COMPLETION_BONUS_COINS, useGame } from "../context/GameContext";
import type { AgeBand } from "../data/avatars";
import { TOTAL_STORY_EVENTS, getStoryProgressByTheme } from "../data/ageContent";

// Compact label + emoji for the per-theme story-coverage breakdown.
const THEME_META: Record<string, { label: string; emoji: string }> = {
  personal: { label: "Personal", emoji: "👤" },
  business: { label: "Business", emoji: "🏪" },
  world: { label: "World", emoji: "🌍" },
  investment: { label: "Investing", emoji: "📈" },
  macro: { label: "Macro", emoji: "⚡" },
};

// ─── "What you learned" — hand-curated reinforcement bullets ────────────────
// Each bullet is intentionally NOT a verbatim copy of the in-event educational
// text. The point is to consolidate the lesson family one more time, in the
// voice of the player's age band, so the takeaway sticks without feeling like
// a recap of something they just read.

interface ThemeRecap {
  key: string;
  emoji: string;
  label: string;
  bullets: string[];
}

const RECAP_BY_BAND: Record<AgeBand, ThemeRecap[]> = {
  "10-13": [
    {
      key: "personal",
      emoji: "👤",
      label: "Personal Money",
      bullets: [
        "Wants and needs feel different — needs come first.",
        "A little saved every week becomes a lot in a year.",
        "Tracking what you spend is like tracking your XP.",
        "Saying \"no\" today can mean a bigger \"yes\" later.",
      ],
    },
    {
      key: "business",
      emoji: "🏪",
      label: "Business Basics",
      bullets: [
        "A side hustle teaches money math faster than allowance.",
        "Customers pay for problems you solve, not effort you spend.",
        "Spend on supplies you'll use, not toys for your shop.",
        "Reinvesting some profits grows next month's earnings.",
      ],
    },
    {
      key: "world",
      emoji: "🌍",
      label: "World Awareness",
      bullets: [
        "Things happening around you affect your money, even at a distance.",
        "Helping others builds trust you can rely on later.",
        "Some events are out of your control — your prep is what matters.",
        "Big news can change prices fast, both up and down.",
      ],
    },
    {
      key: "investment",
      emoji: "📈",
      label: "Investing",
      bullets: [
        "Investing is putting money to work so it grows on its own.",
        "Don't put all your eggs in one basket — spread it out.",
        "Markets go up and down — that's normal, not scary.",
        "Time in the market beats trying to time the market.",
      ],
    },
    {
      key: "macro",
      emoji: "⚡",
      label: "Big Picture",
      bullets: [
        "Inflation is when prices slowly get bigger over time.",
        "Whole economies have good years and bad years, like weather.",
        "When borrowing gets pricey, fewer people buy big things.",
        "Saving in tough times helps your kingdom bounce back.",
      ],
    },
  ],
  "14-17": [
    {
      key: "personal",
      emoji: "👤",
      label: "Personal Finance",
      bullets: [
        "Pay-yourself-first: route part of every dollar to savings before spending.",
        "Compare unit prices, not just sticker prices.",
        "Build a small emergency cushion before chasing wants.",
        "Lifestyle creep eats raises if you let it.",
      ],
    },
    {
      key: "business",
      emoji: "🏪",
      label: "Business",
      bullets: [
        "Margin = price minus cost — chase margin, not just sales.",
        "A loyal repeat customer is worth more than a new one-off.",
        "Fixed costs hurt in slow weeks; keep them lean.",
        "Reputation compounds — good reviews recruit future buyers.",
      ],
    },
    {
      key: "world",
      emoji: "🌍",
      label: "World Awareness",
      bullets: [
        "Local and global news shape jobs, prices, and demand near you.",
        "Community trust is currency you can spend in tough times.",
        "Disruptions create both losers and unexpected winners.",
        "Opportunity cost is real — the road not taken still has a price.",
      ],
    },
    {
      key: "investment",
      emoji: "📈",
      label: "Investing",
      bullets: [
        "Compound growth rewards patience more than picking winners.",
        "Index funds beat most stock-pickers over long periods.",
        "Risk and return are linked — more upside means more downside.",
        "Rebalancing locks in gains and resets your risk dial.",
      ],
    },
    {
      key: "macro",
      emoji: "⚡",
      label: "Macro Forces",
      bullets: [
        "Inflation steals quiet purchasing power from cash sitting still.",
        "Interest rates are the price of borrowing — they steer the economy.",
        "Recessions and recoveries are part of a normal cycle.",
        "Job markets and wages move with the broader business cycle.",
      ],
    },
  ],
  "18-20": [
    {
      key: "personal",
      emoji: "👤",
      label: "Personal Finance",
      bullets: [
        "Cash flow > income — what stays after fixed costs is what compounds.",
        "A 3-6 month emergency fund is the foundation of every other plan.",
        "Tax-advantaged accounts beat taxable for the same dollar invested.",
        "Automate transfers so willpower is not the bottleneck.",
      ],
    },
    {
      key: "business",
      emoji: "🏪",
      label: "Business",
      bullets: [
        "Unit economics beat vibes: model revenue and cost per unit early.",
        "Pricing power comes from differentiation, not cost-cutting.",
        "Cash flow timing kills profitable businesses; mind receivables.",
        "Reinvestment ROI beats distributions in the early growth phase.",
      ],
    },
    {
      key: "world",
      emoji: "🌍",
      label: "World Awareness",
      bullets: [
        "Externalities — climate, regulation, geopolitics — reshape entire sectors.",
        "Network effects mean early movers in trends often capture the most.",
        "Black-swan events reward those with optionality and dry powder.",
        "Civic and policy shifts ripple into personal balance sheets within years.",
      ],
    },
    {
      key: "investment",
      emoji: "📈",
      label: "Investing",
      bullets: [
        "Asset allocation explains most of long-term portfolio variance.",
        "Costs and taxes silently erode returns; minimize both.",
        "Volatility is the price of admission for higher expected returns.",
        "Diversification across uncorrelated assets is a free lunch in finance.",
      ],
    },
    {
      key: "macro",
      emoji: "⚡",
      label: "Macroeconomics",
      bullets: [
        "Real returns matter — inflation must be subtracted from nominal.",
        "Central bank policy ripples through asset prices and credit.",
        "Yield curves and unemployment are leading vs lagging signals.",
        "Currency and trade flows shape long-run earning potential.",
      ],
    },
  ],
};

const HEADLINES_BY_BAND: Record<AgeBand, { eyebrow: string; title: string; sub: string }> = {
  "10-13": {
    eyebrow: "Kingdom Complete",
    title: "You've heard every tale, Money Hero!",
    sub: "Your kingdom has weathered every storm and celebrated every season. Time to put your skills to the test.",
  },
  "14-17": {
    eyebrow: "Kingdom Complete",
    title: "Every Story Told. Every Lesson Earned.",
    sub: "You've seen the full sweep of your kingdom's economy. Take what you've learned into the practice arena.",
  },
  "18-20": {
    eyebrow: "Kingdom Complete",
    title: "The Full Curriculum, Internalized.",
    sub: "You've experienced the complete spectrum of personal, business, and macro decisions. The Quest Map awaits.",
  },
};

export function KingdomCompleteScreen() {
  const { state, navigateTo, startNextTurn, claimStoryCompletionRewards, getLevelName } = useGame();
  const { player } = state;
  const ageBand: AgeBand = player.ageBand ?? "14-17";
  const recap = RECAP_BY_BAND[ageBand];
  const head = HEADLINES_BY_BAND[ageBand];
  const kingdomHealth = player.stats.health;
  const themeBreakdown = getStoryProgressByTheme(player.seenEventIds);

  // Pay out the badge + bonus coins exactly once. Idempotent in the
  // reducer, so a re-mount (StrictMode, dev refresh) cannot double-pay.
  useEffect(() => {
    claimStoryCompletionRewards();
  }, [claimStoryCompletionRewards]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-4 pt-safe pb-safe">
          {/* Hero banner */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 240, damping: 16 }}
            className="rounded-3xl p-6 text-center shadow-2xl bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 border border-yellow-300/40"
          >
            <motion.div
              initial={{ rotate: -12, scale: 0.6 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 220 }}
              className="text-6xl mb-2 select-none"
              aria-hidden
            >
              🏰
            </motion.div>
            <div className="text-amber-950/90 text-[11px] font-black uppercase tracking-widest">
              {head.eyebrow}
            </div>
            <h1 className="text-amber-950 text-2xl font-black mt-1 leading-tight">
              {head.title}
            </h1>
            <p className="text-amber-950/85 text-sm mt-2 leading-snug">{head.sub}</p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/15 text-amber-950 text-[11px] font-bold">
              <span className="select-none">📜</span>
              <span>
                All {TOTAL_STORY_EVENTS} Main Story events played
              </span>
            </div>
          </motion.div>

          {/* Story coverage breakdown — even at completion, players like
              seeing the per-theme split as a "kingdom report card." */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl bg-white/5 border border-white/10 p-4"
          >
            <div className="text-purple-200 text-[11px] font-black uppercase tracking-wider mb-2 text-center">
              📜 Story Coverage by Theme
            </div>
            <ul className="space-y-1.5">
              {themeBreakdown.map((t) => {
                const meta = THEME_META[t.turnType];
                const complete = t.seen >= t.total && t.total > 0;
                const pct = t.total === 0
                  ? 0
                  : Math.round((t.seen / t.total) * 100);
                return (
                  <li key={t.turnType} className="flex items-center gap-2">
                    <span aria-hidden className="text-base select-none w-5 text-center">
                      {meta?.emoji ?? "•"}
                    </span>
                    <span className="text-purple-100 text-[12px] font-semibold w-20 shrink-0">
                      {meta?.label ?? t.turnType}
                    </span>
                    <div className="flex-1 h-2 bg-black/30 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${complete ? "bg-emerald-400/80" : "bg-yellow-300/70"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[12px] font-black tabular-nums w-12 text-right ${complete ? "text-emerald-200" : "text-purple-100"}`}
                    >
                      {t.seen}/{t.total}
                    </span>
                  </li>
                );
              })}
            </ul>
          </motion.div>

          {/* Reward banner — Sage badge + bonus coins */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="rounded-2xl p-4 border-2 border-yellow-400/40 bg-gradient-to-br from-amber-500/15 via-yellow-500/10 to-orange-500/15"
          >
            <div className="text-yellow-200 text-[11px] font-black uppercase tracking-wider text-center mb-2">
              🎁 Completion Rewards
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white/10 border border-yellow-300/30 p-3 text-center">
                <div className="text-3xl select-none">📜</div>
                <div className="text-yellow-100 text-[11px] font-bold uppercase tracking-wider mt-1">
                  Badge Unlocked
                </div>
                <div className="text-white text-sm font-black mt-0.5">Kingdom Sage</div>
              </div>
              <div className="rounded-xl bg-white/10 border border-yellow-300/30 p-3 text-center">
                <div className="text-3xl select-none">🪙</div>
                <div className="text-yellow-100 text-[11px] font-bold uppercase tracking-wider mt-1">
                  Bonus Coins
                </div>
                <div className="text-white text-sm font-black mt-0.5">
                  +{STORY_COMPLETION_BONUS_COINS}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Final stats snapshot */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="rounded-2xl bg-white/5 border border-white/10 p-4"
          >
            <div className="text-purple-200 text-[11px] font-black uppercase tracking-wider mb-3 text-center">
              👑 Kingdom Snapshot
            </div>
            <div className="grid grid-cols-2 gap-2">
              <SnapshotTile emoji="✨" label="XP" value={String(player.xp)} />
              <SnapshotTile emoji="🪙" label="Coins" value={String(player.coins)} />
              <SnapshotTile
                emoji="🎖️"
                label="Level"
                value={`Lv.${player.level}`}
                sub={getLevelName(player.level)}
              />
              <SnapshotTile emoji="❤️" label="Kingdom Health" value={`${kingdomHealth}`} />
            </div>
          </motion.div>

          {/* What you learned */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="rounded-2xl bg-white/5 border border-white/10 p-4"
          >
            <div className="text-purple-200 text-[11px] font-black uppercase tracking-wider mb-2 text-center">
              📚 What You Learned
            </div>
            <p className="text-purple-100/80 text-[11px] text-center leading-snug mb-3">
              Five themes that shape every money decision — yours to carry into
              the Quest Map.
            </p>
            <div className="space-y-3">
              {recap.map((theme, idx) => (
                <motion.div
                  key={theme.key}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + idx * 0.05 }}
                  className="rounded-xl bg-black/20 border border-white/10 p-3"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-lg select-none">{theme.emoji}</span>
                    <span className="text-white text-xs font-bold uppercase tracking-wide">
                      {theme.label}
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {theme.bullets.map((b, i) => (
                      <li
                        key={i}
                        className="text-purple-100 text-[12px] leading-snug pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-yellow-300/70"
                      >
                        {b}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="space-y-2 pt-1"
          >
            <button
              onClick={() => navigateTo("kingdom")}
              className="w-full py-4 rounded-2xl font-black text-base text-purple-950 bg-gradient-to-r from-yellow-300 to-amber-400 shadow-lg active:scale-95 transition-transform min-touch"
            >
              🗺️  Go to the Quest Map →
            </button>
            <button
              onClick={() => startNextTurn()}
              className="w-full py-3 rounded-2xl font-bold text-sm text-white bg-white/10 border border-white/15 active:bg-white/20 min-touch"
            >
              🔁  Replay stories
            </button>
            <p className="text-purple-200/70 text-[10px] text-center mt-1 leading-snug px-2">
              Replay keeps the picker rolling — favorites may repeat. Quest
              Arena is where you put the lessons into practice.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function SnapshotTile({
  emoji,
  label,
  value,
  sub,
}: {
  emoji: string;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center">
      <div className="text-2xl select-none">{emoji}</div>
      <div className="text-purple-300 text-[10px] font-bold uppercase tracking-wider mt-0.5">
        {label}
      </div>
      <div className="text-white text-base font-black leading-tight mt-0.5">{value}</div>
      {sub && <div className="text-purple-200/70 text-[10px] mt-0.5 truncate">{sub}</div>}
    </div>
  );
}
