/**
 * Task #42 — Weekly Royal Briefing demo.
 *
 * Bypasses GameProvider so the live save stays untouched. Lets you preview
 * every weekly theme × every age band × both reveal variants ("weekly" vs
 * the legacy "turn" scroll) in isolation. Useful for content QA without
 * running real wall-clock weeks.
 */
import { useMemo, useState } from "react";
import { AGE_BANDS } from "../data/avatars";
import type { AgeBand } from "../data/avatars";
import { NewsScrollReveal } from "../components/NewsScrollReveal";
import { getCondition, CONDITION_DURATION_CARDS } from "../data/economicConditions";
import {
  WEEKLY_THEMES,
  getIsoWeekKey,
  getThemeForIsoWeek,
  formatIsoWeekLabel,
  WEEKLY_PERK_BOOST_FACTOR,
} from "../data/weeklyThemes";

export function WeeklyBriefingDemoScreen() {
  const [band, setBand] = useState<AgeBand>("14-17");
  const [themeIdx, setThemeIdx] = useState(0);
  const [showReveal, setShowReveal] = useState(false);

  const theme = WEEKLY_THEMES[themeIdx];
  const condition = getCondition(theme.conditionId);
  const headline = theme.headlinePerBand[band];

  const currentIsoWeek = useMemo(() => getIsoWeekKey(), []);
  const currentTheme = useMemo(() => getThemeForIsoWeek(currentIsoWeek), [currentIsoWeek]);
  const currentWeekLabel = useMemo(() => formatIsoWeekLabel(currentIsoWeek), [currentIsoWeek]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 text-white p-4">
      <div className="max-w-md mx-auto space-y-4 pb-safe">
        <header className="pt-safe">
          <h1 className="text-xl font-black">Weekly Royal Briefing — Demo</h1>
          <p className="text-purple-200/80 text-xs mt-1">
            Cycles every theme × age band. Bypasses GameProvider — your real save
            is untouched.
          </p>
        </header>

        <section className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-2">
          <div className="text-[10px] uppercase tracking-wider font-bold text-purple-300">
            This Real-World Week
          </div>
          <div className="text-sm">
            <span className="font-black">{currentIsoWeek}</span>{" "}
            <span className="text-purple-200/70">({currentWeekLabel})</span>
          </div>
          <div className="text-sm">
            Would surface: <span className="font-black">{currentTheme.name}</span>{" "}
            <span className="text-purple-200/70">→ {currentTheme.conditionId}</span>
          </div>
          <div className="text-[11px] text-yellow-100/90">
            ⚡ Amplifier: {currentTheme.amplifierLabel} (×{WEEKLY_PERK_BOOST_FACTOR})
          </div>
        </section>

        <section className="space-y-2">
          <label className="text-[10px] uppercase tracking-wider font-bold text-purple-300 block">
            Age band
          </label>
          <div className="flex gap-2">
            {AGE_BANDS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBand(b.id)}
                className={`flex-1 px-2 py-2 rounded-lg text-xs font-black min-touch ${
                  band === b.id
                    ? "bg-purple-500 text-white"
                    : "bg-white/10 text-purple-100"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <label className="text-[10px] uppercase tracking-wider font-bold text-purple-300 block">
            Theme ({themeIdx + 1} / {WEEKLY_THEMES.length})
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setThemeIdx((i) => (i - 1 + WEEKLY_THEMES.length) % WEEKLY_THEMES.length)}
              className="px-3 py-2 rounded-lg bg-white/10 font-black min-touch"
            >
              ◀
            </button>
            <div className="flex-1 min-w-0 text-center">
              <div className="text-sm font-black truncate">{theme.name}</div>
              <div className="text-[10px] text-purple-300 truncate">
                {theme.id} · {theme.conditionId}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setThemeIdx((i) => (i + 1) % WEEKLY_THEMES.length)}
              className="px-3 py-2 rounded-lg bg-white/10 font-black min-touch"
            >
              ▶
            </button>
          </div>
          <div className="rounded-lg bg-white/5 border border-white/10 p-3 text-xs space-y-1">
            <div>
              <span className="text-purple-300">Headline ({band}):</span>{" "}
              <span className="font-bold">{headline}</span>
            </div>
            <div className="text-yellow-100/90">
              ⚡ {theme.amplifierLabel}
            </div>
            <div className="text-purple-200/70">
              Biases next {CONDITION_DURATION_CARDS} swipes.
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={() => setShowReveal(true)}
          className="w-full py-3 rounded-xl bg-amber-500 text-amber-950 font-black text-sm min-touch"
        >
          Preview Reveal
        </button>

        {showReveal && condition && (
          <NewsScrollReveal
            variant="weekly"
            condition={condition}
            headline={headline}
            biasedCardCount={CONDITION_DURATION_CARDS}
            weekLabel={currentWeekLabel}
            amplifierText={theme.amplifierLabel}
            onClose={() => setShowReveal(false)}
          />
        )}
      </div>
    </div>
  );
}
