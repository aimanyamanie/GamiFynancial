import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { getRoyalAdvisor } from "../data/royalAdvisor";
import { playSfx } from "../services/audio";
import { speakAsAdvisor, stopSpeaking } from "../services/voice";
import { prefersReducedMotion } from "../services/userPreferences";
import {
  QUEST_BUILD,
  chooseQuest,
  questCard,
  questLesson,
  questPreview,
  questScore,
  questStepLines,
} from "../../../../lib/cashflow-quest.mjs";
import type { TrialState } from "../../../../lib/trial-protocol.mjs";

// Post-pilot revision: the pilot's version B storyline played inside the full Money
// Kingdom game. Money logic comes unchanged from the pilot engine; this screen adds the
// kingdom look, the royal advisor, long-run lines on every option and an explained score.
// Revision 2: one tap per step, and only what is new after each choice (no running recap).
// Revision 3: a note that debt stays until repaid, and that the result moves kingdom scores.
// Revision 11: a coin burst when the story ends, bigger for a perfect 3/3.

type Balances = { cash: number; reserves: number; debt: number; incoming: number };
type Recap = { before: Balances; lines: string[] };

function balances(s: TrialState): Balances {
  return {
    cash: s.cash ?? 0,
    reserves: s.reserves ?? 0,
    debt: s.debt ?? 0,
    incoming: s.receipts.filter((r) => r.status === "pending").reduce((n, r) => n + r.amount, 0),
  };
}

const STAGE_ICON: Record<string, string> = {
  payday: "💵",
  routine: "🧾",
  emergency: "💻",
  recovery: "📱",
  complete: "🏁",
};
const STEP: Record<string, number> = { payday: 1, routine: 2, emergency: 3, recovery: 4 };

export function CashflowQuestScreen() {
  const { state, chooseCashflowQuest, continueCashflowQuest, completeCashflowQuest, navigateTo } =
    useGame();
  const quest = state.activeCashflowQuest;
  const advisor = getRoyalAdvisor(state.player.royalAdvisorId);
  const [recap, setRecap] = useState<Recap | null>(null);
  useEffect(() => () => stopSpeaking(), []);

  if (!quest) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-purple-900 p-4">
        <div className="text-white text-center">
          <p>No quest in progress.</p>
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

  const now = balances(quest);
  const done = quest.stage === "complete";
  const card = quest.screen === "decision" ? questCard(quest) : null;
  const step = done ? 4 : STEP[quest.stage] ?? 1;
  const finished = done ? 4 : step - 1;

  const choose = (id: string) => {
    let lines: string[] = [];
    try {
      lines = questStepLines(quest, chooseQuest(quest, id));
    } catch {
      lines = [];
    }
    setRecap({ before: now, lines });
    if (lines.length) speakAsAdvisor(lines.join(" "), advisor.id);
    chooseCashflowQuest(id);
  };

  const tiles: { key: keyof Balances; label: string; icon: string; goodUp: boolean | null }[] = [
    { key: "cash", label: "Wallet", icon: "👛", goodUp: true },
    { key: "reserves", label: "Savings", icon: "🛡️", goodUp: true },
    { key: "debt", label: "You owe", icon: "📜", goodUp: false },
    { key: "incoming", label: "On the way", icon: "📦", goodUp: null },
  ];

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
          <span className="bg-emerald-500/25 border border-emerald-400/30 rounded-full px-2.5 py-1 text-emerald-200 text-[10px] font-bold uppercase tracking-wider">
            💵 First Paycheck Story · {done ? "Complete" : `Step ${step} of 4`}
          </span>
        </div>
        <div className="max-w-md mx-auto pb-3">
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all"
              style={{ width: `${finished * 25}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-3 pb-safe">
          <section aria-label="Your money" className="grid grid-cols-4 gap-2">
            {tiles.map((t) => {
              const change = recap ? now[t.key] - recap.before[t.key] : 0;
              const good = t.goodUp === null ? null : t.goodUp ? change > 0 : change < 0;
              return (
                <div
                  key={t.key}
                  className="rounded-2xl bg-white/5 border border-white/10 p-2 text-center"
                >
                  <div className="text-lg" aria-hidden="true">{t.icon}</div>
                  <div className="text-white/60 text-[10px] font-bold uppercase tracking-wider">
                    {t.label}
                  </div>
                  <div className="text-white font-black text-lg tabular-nums">{now[t.key]}</div>
                  {change !== 0 && good !== null && (
                    <div className={`text-[11px] font-bold ${good ? "text-emerald-300" : "text-rose-300"}`}>
                      {change > 0 ? "▲ +" : "▼ "}
                      {change}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
          {now.debt > 0 && (
            <p className="text-rose-200/90 text-[11px] leading-snug px-1">
              📜 What you owe stays until you choose to repay it. Cash in your wallet does not cancel it.
            </p>
          )}

          {recap && recap.lines.length > 0 && (
            <motion.section
              key={`recap-${quest.stage}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl p-4 bg-white/5 border border-white/10 space-y-2"
            >
              <div className="flex items-center gap-2 text-amber-200 text-xs font-bold">
                <span className="text-xl" aria-hidden="true">{advisor.portraitEmoji}</span>
                {advisor.name} · What happened
              </div>
              {recap.lines.map((line, i) => (
                <p key={i} className="text-white/85 text-sm leading-snug">
                  {line}
                </p>
              ))}
            </motion.section>
          )}

          {card && (
            <motion.section
              key={quest.stage}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl p-5 bg-gradient-to-br from-amber-500/15 via-yellow-500/10 to-orange-500/10 border border-amber-400/30 space-y-3"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl select-none" aria-hidden="true">{STAGE_ICON[quest.stage]}</span>
                <h2 className="text-white font-black text-lg">{card.title}</h2>
              </div>
              <p className="text-white/90 text-sm leading-relaxed">{card.text}</p>
              <div className="space-y-2">
                {card.options.map((o) => {
                  let after: { cash: number; reserves: number; debt: number } | null = null;
                  try {
                    after = questPreview(quest, o.id);
                  } catch {
                    after = null;
                  }
                  return (
                    <button
                      key={o.id}
                      onClick={() => choose(o.id)}
                      className="w-full text-left rounded-2xl p-3 bg-white/10 border border-white/15 hover:bg-white/15 active:scale-[0.98] transition min-touch"
                    >
                      <div className="text-white font-bold text-sm">{o.label}</div>
                      <div className="text-emerald-200/90 text-xs mt-0.5">{o.longRun || o.detail}</div>
                      {after && (
                        <div className="text-white/50 text-[11px] mt-1 tabular-nums">
                          After: wallet {after.cash} · savings {after.reserves} · owe {after.debt}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.section>
          )}

          {/* A quest saved by the earlier build can still be waiting on its result screen. */}
          {!card && !done && (
            <button
              onClick={continueCashflowQuest}
              className="w-full py-3 rounded-2xl font-black bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95 transition-transform min-touch"
            >
              Continue →
            </button>
          )}

          {done && <QuestScore quest={quest} />}

          {done && (
            <p className="text-purple-200 text-xs text-center leading-snug px-2">
              Next, your kingdom stats (out of 100) move up or down based on how this went.
            </p>
          )}
          {done && (
            <button
              onClick={completeCashflowQuest}
              className="w-full py-4 rounded-2xl font-black text-lg bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg active:scale-95 transition-transform min-touch"
            >
              Claim rewards & see your kingdom →
            </button>
          )}
          <p className="text-white/30 text-[10px] text-center">Build {QUEST_BUILD}</p>
        </div>
      </div>
    </div>
  );
}

function Celebration({ score, max }: { score: number; max: number }) {
  const reduced = prefersReducedMotion();
  const perfect = score === max;
  const count = perfect ? 34 : score === 2 ? 20 : 12;
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        emoji: i % 3 === 0 && perfect ? "✨" : i % 4 === 0 ? "🎉" : "🪙",
        x: (Math.random() - 0.5) * 320,
        y: -(90 + Math.random() * 170),
        rot: (Math.random() - 0.5) * 540,
        delay: Math.random() * 0.25,
        size: 14 + Math.random() * 12,
      })),
    [count, perfect],
  );
  useEffect(() => {
    playSfx("coinAward");
    const t = perfect ? window.setTimeout(() => playSfx("chime"), 300) : 0;
    return () => window.clearTimeout(t);
  }, [perfect]);
  if (reduced) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-6 flex justify-center overflow-visible z-10">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute select-none"
          style={{ fontSize: p.size }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
          animate={{
            x: [0, p.x * 0.7, p.x],
            y: [0, p.y, p.y + 260],
            opacity: [0, 1, 0],
            scale: [0.4, 1, 0.9],
            rotate: p.rot,
          }}
          transition={{ duration: 1.6, delay: p.delay, ease: "easeOut", times: [0, 0.35, 1] }}
        >
          {p.emoji}
        </motion.span>
      ))}
    </div>
  );
}

function QuestScore({ quest }: { quest: TrialState }) {
  const { items, score, max } = questScore(quest);
  const perfect = score === max;
  return (
    <motion.section
      initial={prefersReducedMotion() ? false : { scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }}
      className="relative rounded-3xl p-5 bg-gradient-to-br from-emerald-500/15 to-teal-500/10 border border-emerald-400/30 space-y-3"
    >
      <Celebration score={score} max={max} />
      <div className="text-center">
        <div className="text-3xl" aria-hidden="true">{perfect ? "🏆" : score === 2 ? "🎉" : "👏"}</div>
        <div className="text-amber-200 font-black text-base">
          {perfect ? "Perfect! Story complete" : "Story complete!"}
        </div>
      </div>
      <div className="flex items-baseline justify-between">
        <h2 className="text-white font-black text-lg">Your score</h2>
        <span className="text-emerald-200 font-black text-2xl tabular-nums">
          {score}/{max}
        </span>
      </div>
      <ul className="space-y-1.5">
        {items.map((it) => (
          <li key={it.label} className="text-sm">
            <span className="text-white font-bold">
              {it.ok ? "✅ " : "⚠️ "}
              {it.label}
            </span>
            <span className="text-white/60 text-xs"> · {it.why}</span>
          </li>
        ))}
      </ul>
      <p className="text-amber-100 text-sm font-semibold leading-snug">{questLesson(quest)}</p>
    </motion.section>
  );
}
