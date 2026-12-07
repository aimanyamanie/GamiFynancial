import { motion } from "framer-motion";
import { useGame } from "../context/GameContext";
import {
  ROYAL_ADVISOR_IDS,
  ROYAL_ADVISORS,
  getAdvisorSamples,
  type RoyalAdvisorId,
} from "../data/royalAdvisor";
import { AdvisorVoicePreview } from "../components/AdvisorVoicePreview";

/**
 * Task #26 — Settings screen.
 *
 * Reached via the ⚙️ row on the Dashboard. Only surfaces the Royal Advisor
 * swap today, but is the obvious home for any future game-wide preferences
 * (sound, motion overrides, etc.). The Reset Kingdom button intentionally
 * stays on the dashboard so it doesn't get buried two taps deep.
 */
export function SettingsScreen() {
  const { state, navigateTo, setRoyalAdvisor } = useGame();
  const currentId = state.player.royalAdvisorId;
  const ageBand = state.player.ageBand;

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-950 via-indigo-950 to-purple-950 text-white">
      <div className="max-w-md mx-auto px-4 py-6 min-h-screen flex flex-col pt-safe pb-safe">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => navigateTo("dashboard")}
            className="text-purple-200 text-sm py-1 min-touch flex items-center gap-1"
            aria-label="Back to kingdom"
          >
            ← Back
          </button>
          <div className="text-purple-300 text-[10px] font-black uppercase tracking-widest">
            Settings
          </div>
          <div className="w-12" aria-hidden />
        </div>

        <section className="space-y-3">
          <header>
            <h1 className="text-xl font-black">Royal Advisor</h1>
            <p className="text-purple-200/80 text-xs mt-1 leading-snug">
              Your guide's voice and presence. Swapping changes who appears
              after each swipe — your stats, coins, and progress don't move.
            </p>
          </header>

          <div className="space-y-2">
            {ROYAL_ADVISOR_IDS.map((id) => {
              const adv = ROYAL_ADVISORS[id];
              const selected = id === currentId;
              return (
                <AdvisorOption
                  key={id}
                  id={id}
                  selected={selected}
                  onSelect={() => setRoyalAdvisor(id, "settings")}
                  name={adv.name}
                  portraitEmoji={adv.portraitEmoji}
                  intro={adv.intro}
                  samples={getAdvisorSamples(adv, ageBand)}
                />
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function AdvisorOption({
  id,
  selected,
  onSelect,
  name,
  portraitEmoji,
  intro,
  samples,
}: {
  id: RoyalAdvisorId;
  selected: boolean;
  onSelect: () => void;
  name: string;
  portraitEmoji: string;
  intro: string;
  samples: readonly string[];
}) {
  // Task #27 — restructured from a single <button> to a div wrapper so the
  // "Hear another" preview pill (itself a <button>) can live inside without
  // nesting buttons. The top section remains a button so picking the
  // advisor is still a single tap; the preview pill is a sibling button
  // that stops propagation so cycling lines never accidentally re-selects.
  return (
    <div
      className={`rounded-2xl border-2 transition-colors overflow-hidden ${
        selected
          ? "bg-amber-400/15 border-amber-300/70"
          : "bg-white/5 border-white/15"
      }`}
      data-advisor-id={id}
    >
      <motion.button
        type="button"
        onClick={onSelect}
        whileTap={{ scale: 0.98 }}
        className={`w-full text-left p-4 min-touch flex gap-3 items-start ${
          selected ? "" : "active:bg-white/10"
        }`}
        aria-pressed={selected}
        aria-label={`Choose ${name} as Royal Advisor`}
      >
        <span className="text-4xl select-none shrink-0" aria-hidden>
          {portraitEmoji}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-black text-base">{name}</span>
            {selected && (
              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-300/80 text-purple-950 px-1.5 py-0.5 rounded">
                Current
              </span>
            )}
          </div>
          <p className="text-purple-100/85 text-xs mt-1 leading-snug">{intro}</p>
        </div>
      </motion.button>
      <div className="px-4 pb-3 -mt-1">
        <AdvisorVoicePreview lines={samples} advisorName={name} advisorId={id} />
      </div>
    </div>
  );
}
