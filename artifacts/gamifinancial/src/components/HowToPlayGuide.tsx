import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { STAT_META, STAT_ORDER } from "../data/kingdomStats";
import { STAT_EXPLAINERS, markGuideSeen } from "../data/howToPlay";

/**
 * Post-pilot revision 3 — the one-minute "How to play" guide.
 * Shown once on the kingdom screen, and any time from the "How to play" button.
 * Page 1: the recommended way to play. Page 2: what each kingdom score means.
 * Page 3: coins in a story vs kingdom scores.
 */
export function HowToPlayGuide({
  open,
  startPage = 0,
  brief = false,
  ageBand,
  onClose,
}: {
  open: boolean;
  startPage?: number;
  /** First automatic showing: page 1 with "Let's play" as the main button. */
  brief?: boolean;
  ageBand: string | null;
  onClose: () => void;
}) {
  const [page, setPage] = useState(startPage);
  const pages = 3;
  useEffect(() => {
    if (open) setPage(startPage);
  }, [open, startPage]);
  const close = () => {
    markGuideSeen();
    setPage(0);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="guide"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-label="How to play"
        >
          <motion.div
            initial={{ y: 30 }}
            animate={{ y: 0 }}
            className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-3xl bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 border border-white/15 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="text-amber-200 text-[11px] font-black uppercase tracking-wider">
                How to play · {page + 1} of {pages}
              </div>
              <button onClick={close} className="text-purple-200 text-sm min-touch px-2" aria-label="Close guide">
                ✕
              </button>
            </div>

            {page === 0 && (
              <section className="space-y-3">
                <h2 className="text-white font-black text-xl">Start with the Main Story</h2>
                <p className="text-purple-200 text-xs leading-snug">
                  Your goal: a strong kingdom, with savings built, debt under control, smart
                  investments, growing business income, and room for surprises.
                </p>
                <ol className="space-y-2.5 text-purple-50 text-sm leading-snug">
                  <li>
                    <b className="text-yellow-200">1. Play the Main Story.</b> Each turn, read what
                    happens, pick a choice, and see how your kingdom changes.
                  </li>
                  <li>
                    <b className="text-yellow-200">2. Every 5 turns</b> you get a Strategy Review that
                    shows how well your kingdom is doing. Then you write your biggest takeaway in
                    your Kingdom Journal, as you do after the First Paycheck Story.
                  </li>
                  <li>
                    <b className="text-yellow-200">3. Everything else is optional.</b> Quest Map gives
                    extra practice quests. Build &amp; Earn, Council Cards and Wardrobe are where you
                    use coins and rewards: buildings that earn coins, cards with small bonuses, and
                    outfits (looks only). Fund Arena opens after 3 Main Story turns or Level 2.
                  </li>
                  {ageBand === "18-20" && (
                    <li>
                      <b className="text-emerald-200">First Paycheck Story.</b> Your first Main Story
                      turn: a 4-step story about your first paycheck, where you see your wallet,
                      savings and debt change.
                    </li>
                  )}
                </ol>
              </section>
            )}

            {page === 1 && (
              <section className="space-y-3">
                <h2 className="text-white font-black text-xl">Your kingdom stats</h2>
                <p className="text-purple-200 text-xs">
                  Each stat runs from 0 to 100. <b className="text-emerald-300">↑</b> means higher is
                  better; <b className="text-amber-300">↓</b> means lower is better.
                </p>
                <ul className="space-y-2">
                  {STAT_ORDER.map((k) => {
                    const m = STAT_META[k];
                    const up = m.goodDirection === "up";
                    return (
                      <li key={k} className="rounded-xl bg-white/5 border border-white/10 px-3 py-2">
                        <div className="flex items-center gap-2 text-white text-sm font-bold">
                          <span aria-hidden="true">{m.emoji}</span>
                          {m.shortLabel}
                          <span className={`text-xs ${up ? "text-emerald-300" : "text-amber-300"}`}>
                            {up ? "↑ higher is better" : "↓ lower is better"}
                          </span>
                        </div>
                        <p className="text-purple-100/90 text-xs leading-snug mt-0.5">{STAT_EXPLAINERS[k]}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {page === 2 && (
              <section className="space-y-3">
                <h2 className="text-white font-black text-xl">Coins and stats are different</h2>
                <ul className="space-y-2.5 text-purple-50 text-sm leading-snug">
                  <li>
                    <b className="text-yellow-200">🪙 Coins are rewards.</b> You earn them by playing and
                    spend them in Build.
                  </li>
                  <li>
                    <b className="text-yellow-200">Money in a story</b> (Wallet, Savings, You owe) is only
                    for that story. You owe money there until you choose to repay it, even if you have cash.
                  </li>
                  <li>
                    <b className="text-yellow-200">Kingdom stats (0–100)</b> show the overall health of
                    your kingdom. When a story ends, its result moves them up or down a little.
                  </li>
                  <li>
                    <b className="text-yellow-200">👾 The Impulse Monster</b> grows when you choose impulse
                    spending, borrowing or risky moves, and shrinks when you save. It shows your
                    habits; it does not change your stats. Keep it sleepy.
                  </li>
                </ul>
                <p className="text-purple-200 text-xs leading-snug rounded-xl bg-white/5 border border-white/10 p-3">
                  Example: finish a story still owing 85 coins, and your kingdom's Debt stat goes up
                  a little. Finish with savings left, and your Savings stat goes up.
                </p>
              </section>
            )}

            <div className="flex gap-2 pt-1">
              {page > 0 && (
                <button
                  onClick={() => setPage(page - 1)}
                  className="flex-1 py-3 rounded-2xl font-bold text-sm text-white bg-white/10 border border-white/15 min-touch"
                >
                  ← Back
                </button>
              )}
              {brief && page === 0 && (
                <button
                  onClick={() => setPage(1)}
                  className="flex-1 py-3 rounded-2xl font-bold text-sm text-white bg-white/10 border border-white/15 min-touch"
                >
                  Learn more →
                </button>
              )}
              <button
                onClick={() => (page < pages - 1 && !(brief && page === 0) ? setPage(page + 1) : close())}
                className="flex-1 py-3 rounded-2xl font-black text-sm bg-gradient-to-r from-yellow-300 to-amber-400 text-purple-950 min-touch"
              >
                {page < pages - 1 && !(brief && page === 0) ? "Next →" : "Let's play"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
