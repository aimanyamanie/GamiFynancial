import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import { getRoyalAdvisor } from "../data/royalAdvisor";
import { playSfx } from "../services/audio";
import { speakAsAdvisor, stopSpeaking } from "../services/voice";
import { prefersReducedMotion } from "../services/userPreferences";
import {
  JOURNAL_REWARD,
  OWN_WORDS_MAX,
  type JournalOption,
} from "../../../../lib/kingdom-journal.mjs";

// Revision 19 (December 6, 2026): the Kingdom Journal. After the First Paycheck Story and
// after each Strategy Review, the Royal Advisor asks what the most important thing was.
// The player taps one of their own takeaways or writes one in their own words (bigger
// reward). Picking the misconception shows an immediate correction. Without a pending
// prompt, the screen lists the journal so far.

type Done = { text: string; coins: number; ownWords: boolean; correction?: string };

function CoinDrop({ big }: { big: boolean }) {
  const reduced = prefersReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: big ? 22 : 10 }, (_, i) => ({
        id: i,
        emoji: big && i % 4 === 0 ? "✨" : "🪙",
        x: (Math.random() - 0.5) * 300,
        delay: Math.random() * 0.35,
        size: 14 + Math.random() * 12,
      })),
    [big],
  );
  useEffect(() => {
    playSfx("coinAward");
    const t = big ? window.setTimeout(() => playSfx("chime"), 300) : 0;
    return () => window.clearTimeout(t);
  }, [big]);
  if (reduced) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex justify-center z-10">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute select-none"
          style={{ fontSize: p.size }}
          initial={{ x: p.x, y: -40, opacity: 0 }}
          animate={{ y: [-40, 120, 260], opacity: [0, 1, 0], rotate: [0, 180, 360] }}
          transition={{ duration: 1.5, delay: p.delay, ease: "easeIn" }}
        >
          {p.emoji}
        </motion.span>
      ))}
    </div>
  );
}

export function JournalScreen() {
  const { state, submitJournal, skipJournal, navigateTo } = useGame();
  const prompt = state.pendingJournal;
  const advisor = getRoyalAdvisor(state.player.royalAdvisorId);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const [done, setDone] = useState<Done | null>(null);

  useEffect(() => {
    if (prompt) speakAsAdvisor(prompt.question, advisor.id);
    return () => stopSpeaking();
  }, [prompt?.question, advisor.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (o: JournalOption) => {
    if (!prompt) return;
    const correction = o.kind === "misconception" ? prompt.correction : undefined;
    setDone({ text: o.kind === "misconception" ? prompt.correctedText ?? o.text : o.text, coins: JOURNAL_REWARD.pick, ownWords: false, correction });
    speakAsAdvisor(correction ?? "Well noted. I'll write that in your journal.", advisor.id);
    submitJournal({ optionId: o.id });
  };

  const saveOwn = () => {
    const t = text.replace(/\s+/g, " ").trim();
    if (t.length < 3 || !prompt) return;
    setDone({ text: t.slice(0, OWN_WORDS_MAX), coins: JOURNAL_REWARD.ownWords, ownWords: true });
    speakAsAdvisor("In your own words. That's the kind of lesson that sticks.", advisor.id);
    submitJournal({ ownWords: t });
  };

  const entries = [...state.player.journal].reverse();

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 flex flex-col">
      <div className="bg-black/30 backdrop-blur-sm border-b border-white/10 px-4 pt-safe shrink-0">
        <div className="max-w-md mx-auto py-3 flex items-center justify-between">
          {prompt || done ? (
            <span className="w-16" />
          ) : (
            <button onClick={() => navigateTo("dashboard")} className="text-purple-200 text-sm font-bold min-touch">
              ← Kingdom
            </button>
          )}
          <div className="text-amber-200 text-xs uppercase font-black tracking-wider">📔 Kingdom Journal</div>
          <span className="w-16" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-md mx-auto w-full p-4 space-y-4 pb-safe relative">
          {done && <CoinDrop big={done.ownWords} />}

          {prompt && !done && (
            <>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl p-4 bg-white/10 border border-white/15"
              >
                <div className="flex items-center gap-2 text-purple-200 text-xs font-bold uppercase tracking-wider mb-1">
                  <span className="text-xl" aria-hidden="true">{advisor.portraitEmoji}</span>
                  {advisor.name} asks
                </div>
                <p className="text-white text-lg font-black leading-snug">{prompt.question}</p>
                <p className="text-purple-200/90 text-xs mt-1">
                  Tap one for 🪙 {JOURNAL_REWARD.pick}, or write your own for 🪙 {JOURNAL_REWARD.ownWords}.
                </p>
              </motion.div>

              {!writing && (
                <div className="space-y-2">
                  {prompt.options.map((o, i) => (
                    <motion.button
                      key={o.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.06 }}
                      onClick={() => pick(o)}
                      className="w-full text-left rounded-2xl p-4 bg-white/5 border border-white/15 text-white text-sm font-semibold leading-snug active:scale-[0.98] transition-transform min-touch"
                    >
                      {o.text}
                    </motion.button>
                  ))}
                  <button
                    onClick={() => setWriting(true)}
                    className="w-full rounded-2xl p-4 bg-amber-400/15 border border-amber-300/40 text-amber-100 text-sm font-black active:scale-[0.98] transition-transform min-touch"
                  >
                    ✍️ In my own words (🪙 {JOURNAL_REWARD.ownWords})
                  </button>
                </div>
              )}

              {writing && (
                <div className="space-y-2">
                  <label htmlFor="journal-own" className="text-purple-200 text-xs font-bold">
                    One sentence is enough.
                  </label>
                  <textarea
                    id="journal-own"
                    value={text}
                    maxLength={OWN_WORDS_MAX}
                    onChange={(e) => setText(e.target.value)}
                    rows={3}
                    placeholder="The most important thing I learned is…"
                    className="w-full rounded-2xl p-3 bg-white/10 border border-white/20 text-white text-sm placeholder:text-white/40"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => setWriting(false)} className="flex-1 py-3 rounded-2xl bg-white/10 text-white text-sm font-bold min-touch">
                      Back
                    </button>
                    <button
                      onClick={saveOwn}
                      disabled={text.trim().length < 3}
                      className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-950 text-sm font-black disabled:opacity-40 min-touch"
                    >
                      Save to journal
                    </button>
                  </div>
                </div>
              )}

              <button onClick={skipJournal} className="w-full text-purple-300/80 text-xs underline py-2">
                Skip for now
              </button>
            </>
          )}

          {done && (
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="space-y-3">
              {done.correction && (
                <div className="rounded-2xl p-4 bg-rose-500/15 border border-rose-300/40">
                  <div className="text-rose-200 text-xs font-black uppercase tracking-wider mb-1">
                    {advisor.portraitEmoji} {advisor.name}
                  </div>
                  <p className="text-white text-sm leading-relaxed">{done.correction}</p>
                </div>
              )}
              <div className="rounded-2xl p-4 bg-amber-400/15 border border-amber-300/40 text-center">
                <div className="text-amber-200 text-xs font-black uppercase tracking-wider">
                  {done.ownWords ? "✨ Insight stamp · your own words" : "📔 Saved to your journal"}
                </div>
                <p className="text-white text-base font-bold mt-2 leading-snug">“{done.text}”</p>
                <p className="text-amber-200 text-sm font-black mt-2">+🪙 {done.coins} coins</p>
              </div>
              <button
                onClick={() => navigateTo("dashboard")}
                className="w-full py-4 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-2xl font-black text-base text-purple-950 shadow-lg active:scale-95 transition-transform min-touch"
              >
                🏰 Back to Kingdom
              </button>
            </motion.div>
          )}

          {!prompt && !done && (
            <div className="space-y-2">
              <p className="text-purple-200 text-sm">
                Your takeaways from the Main Story. A new page is added after the First Paycheck Story and every Strategy Review.
              </p>
              {entries.length === 0 && (
                <div className="rounded-2xl p-4 bg-white/5 border border-white/10 text-white/80 text-sm">
                  No entries yet. Play the Main Story to write your first one.
                </div>
              )}
              {entries.map((e, i) => (
                <div key={i} className="rounded-2xl p-4 bg-white/5 border border-white/10">
                  <div className="text-purple-300 text-[11px] font-bold uppercase tracking-wider">
                    Turn {e.turn} · {e.source === "quest" ? "First Paycheck Story" : "Strategy Review"}
                    {e.ownWords ? " · ✨ own words" : ""}
                  </div>
                  <p className="text-white text-sm mt-1 leading-snug">{e.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
