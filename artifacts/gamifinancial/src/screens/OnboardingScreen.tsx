import { useEffect, useRef, useState } from "react";
import { musicWaitingForTap, subscribeMusicPlaying } from "../services/music";
import { subscribeAudioMuted } from "../services/userPreferences";
import { motion, AnimatePresence } from "framer-motion";
import { useGame } from "../context/GameContext";
import { AVATARS, AVATAR_START, AGE_BANDS, type Avatar, type AgeBand } from "../data/avatars";
import { STAT_META } from "../data/kingdomStats";
import {
  ROYAL_ADVISOR_IDS,
  ROYAL_ADVISORS,
  DEFAULT_ROYAL_ADVISOR_ID,
  getAdvisorSamples,
  type RoyalAdvisorId,
} from "../data/royalAdvisor";
import { AdvisorVoicePreview } from "../components/AdvisorVoicePreview";

const STARS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  width: (i * 7 + 13) % 4 + 1,
  top: (i * 17 + 5) % 100,
  left: (i * 23 + 11) % 100,
  opacity: ((i * 13 + 7) % 6) / 10 + 0.05,
  duration: (i * 11 + 20) % 3 + 2,
  delay: (i * 7) % 20 / 10,
}));

const SIDE_BUILDINGS = ["🛖", "🏦", "🏙️", "🏭", "🏛️"];

type OnboardStep = "age" | "avatar" | "advisor" | "welcome";

function QuickFactCard({ icon, label, text }: { icon: string; label: string; text: string }) {
  return (
    <div className="flex items-start gap-3 bg-white/10 rounded-2xl p-3.5 border border-white/20">
      <span className="text-2xl shrink-0 mt-0.5">{icon}</span>
      <div>
        <div className="text-white font-bold text-sm">{label}</div>
        <div className="text-purple-200 text-sm leading-snug mt-0.5">{text}</div>
      </div>
    </div>
  );
}

export function OnboardingScreen() {
  const { completeOnboarding, setRoyalAdvisor } = useGame();
  const [step, setStep] = useState<OnboardStep>("age");
  // Revision 12: browsers block sound until the first tap, so the first screen
  // says how to start the music. The hint disappears as soon as it plays.
  const [needsTap, setNeedsTap] = useState(() => musicWaitingForTap());
  useEffect(() => {
    const upd = () => setNeedsTap(musicWaitingForTap());
    const t = window.setTimeout(upd, 300);
    const u1 = subscribeMusicPlaying(upd);
    const u2 = subscribeAudioMuted(upd);
    return () => {
      window.clearTimeout(t);
      u1();
      u2();
    };
  }, []);
  const [selectedAge, setSelectedAge] = useState<AgeBand | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState<Avatar | null>(null);
  // Task #26 — Royal Advisor pick. Defaults to Magnus so a player who blasts
  // through the step with "Continue" still ends up with the established voice.
  const [selectedAdvisor, setSelectedAdvisor] = useState<RoyalAdvisorId>(
    DEFAULT_ROYAL_ADVISOR_ID,
  );

  const handleAgeNext = () => { if (selectedAge) setStep("avatar"); };
  const avatarContinueRef = useRef<HTMLButtonElement>(null);
  const handleAvatarNext = () => { if (selectedAvatar) setStep("advisor"); };
  const handleAdvisorPick = (id: RoyalAdvisorId) => {
    // Task #26 — tap-to-select-AND-advance. The onboarding picker is one
    // tap = commit, mirroring the avatar step. Every pick (including the
    // default Magnus on a fast tap) fires `advisor.selected` with source
    // "onboarding" so the funnel reliably records new-player choices.
    setSelectedAdvisor(id);
    setRoyalAdvisor(id, "onboarding");
    setStep("welcome");
  };
  const handleStart = () => {
    if (selectedAge && selectedAvatar) completeOnboarding(selectedAge, selectedAvatar);
  };

  const isYoung = selectedAge === "10-13";

  const quickFacts = [
    {
      icon: "✨",
      label: "XP",
      text: isYoung
        ? "Every choice and story earns XP. Get more XP to level up!"
        : "Every choice and story you finish earns XP. More XP means a higher level.",
    },
    {
      icon: "🪙",
      label: "Coins",
      text: isYoung
        ? "Coins are rewards. Spend them on buildings for your kingdom!"
        : "Coins are rewards you spend on buildings that earn more coins. They are not your kingdom's stats.",
    },
    {
      icon: "🏰",
      label: "Your kingdom",
      text: isYoung
        ? "Every choice changes your kingdom's stats. Save, plan ahead and watch it grow!"
        : "Every choice moves your kingdom's 9 stats (out of 100). Start with the Main Story.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-700 via-purple-800 to-indigo-900 flex flex-col items-center justify-center p-4 relative overflow-hidden pt-safe">
      {/* Static twinkling stars */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        {STARS.map((s) => (
          <motion.div
            key={s.id}
            className="absolute rounded-full bg-white"
            style={{ width: s.width, height: s.width, top: `${s.top}%`, left: `${s.left}%`, opacity: s.opacity }}
            animate={{ opacity: [s.opacity, s.opacity + 0.4, s.opacity] }}
            transition={{ duration: s.duration, repeat: Infinity, delay: s.delay }}
          />
        ))}
      </div>

      {/* Floating building emojis */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
        {SIDE_BUILDINGS.map((emoji, i) => (
          <motion.div
            key={i}
            className="absolute text-2xl opacity-10 select-none"
            style={{ top: `${12 + i * 16}%`, left: i % 2 === 0 ? "4%" : "87%" }}
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3 + i * 0.4, repeat: Infinity, ease: "easeInOut", delay: i * 0.6 }}
          >
            {emoji}
          </motion.div>
        ))}
      </div>

      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-6 relative z-10"
      >
        <motion.div
          animate={{ rotate: [0, -4, 4, -4, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 5 }}
          className="text-6xl mb-3 select-none"
        >
          🏰
        </motion.div>
        <h1 className="text-4xl font-black text-white drop-shadow-lg tracking-tight">GamiFynancial</h1>
        <div className="text-yellow-300 font-black text-lg tracking-wide">Money Kingdom</div>
        <p className="text-purple-200 text-sm mt-1">Learn money by building your kingdom.</p>
      </motion.div>

      <AnimatePresence mode="wait">

        {/* ── Step 1: Age ───────────────────────────────────────────── */}
        {step === "age" && (
          <motion.div
            key="age"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="bg-white/15 backdrop-blur-md rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-white/25 relative z-10"
          >
            {needsTap && (
              <button
                type="button"
                className="mx-auto mb-3 flex items-center gap-1.5 text-[11px] font-bold text-amber-100 bg-amber-400/15 border border-amber-300/40 rounded-full px-3 py-1"
              >
                🎵 Tap anywhere to start the music
              </button>
            )}
            <h2 className="text-white text-2xl font-bold text-center mb-1">How old are you?</h2>
            <p className="text-purple-200 text-center text-sm mb-5">We'll tailor the stories and questions to your age</p>
            <div className="flex flex-col gap-3">
              {AGE_BANDS.map((band) => (
                <button
                  key={band.id}
                  onClick={() => setSelectedAge(band.id)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all duration-150 min-touch ${
                    selectedAge === band.id
                      ? "bg-white border-yellow-400 shadow-lg scale-[1.02]"
                      : "bg-white/10 border-white/30 text-white active:bg-white/25"
                  }`}
                >
                  <div className={`font-bold text-lg leading-tight ${selectedAge === band.id ? "text-purple-800" : "text-white"}`}>
                    {band.modeIcon} {band.label} years old
                  </div>
                  <div className={`text-sm mt-0.5 ${selectedAge === band.id ? "text-purple-500" : "text-purple-200"}`}>
                    {band.modeName} · {band.description}
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={handleAgeNext}
              disabled={!selectedAge}
              className={`mt-5 w-full py-4 rounded-2xl font-bold text-lg transition-all duration-150 min-touch ${
                selectedAge
                  ? "bg-yellow-400 text-purple-900 shadow-lg active:scale-95"
                  : "bg-white/10 text-white/40 cursor-not-allowed"
              }`}
            >
              Continue →
            </button>
          </motion.div>
        )}

        {/* ── Step 2: Avatar ────────────────────────────────────────── */}
        {step === "avatar" && (
          <motion.div
            key="avatar"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="bg-white/15 backdrop-blur-md rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-white/25 relative z-10"
          >
            <button onClick={() => setStep("age")} className="text-purple-200 text-sm mb-3 flex items-center gap-1 py-1 min-touch">
              ← Back
            </button>
            <h2 className="text-white text-2xl font-bold text-center mb-1">Choose your character</h2>
            {/* Cosmetic-only framing — make sure no one feels they're picking
                a "weaker" character. */}
            <p className="text-purple-100 text-center text-sm leading-snug mb-4">
              Each one starts your kingdom with different strengths and weaknesses. All are
              equally strong overall.
            </p>
            <div className="flex flex-col gap-2">
              {AVATARS.map((avatar) => (
                <button
                  key={avatar.id}
                  onClick={() => {
                    setSelectedAvatar(avatar);
                    // Revision 17: bring Continue into view after a pick (the list is long on phones).
                    window.setTimeout(() => avatarContinueRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
                  }}
                  className={`px-3 py-2.5 rounded-2xl border-2 text-left flex items-center gap-3 transition-all duration-150 min-touch ${
                    selectedAvatar?.id === avatar.id
                      ? "bg-white border-yellow-400 shadow-lg scale-[1.02]"
                      : "bg-white/10 border-white/30 text-white active:bg-white/25"
                  }`}
                >
                  <div className="text-3xl select-none">{avatar.emoji}</div>
                  <div>
                    <div className={`font-bold text-lg leading-tight ${selectedAvatar?.id === avatar.id ? "text-purple-800" : "text-white"}`}>
                      {avatar.name}
                    </div>
                    {selectedAvatar?.id === avatar.id && (
                      <div className="text-sm mt-0.5 leading-snug text-purple-500">{avatar.description}</div>
                    )}
                    {AVATAR_START[avatar.id] && (
                      <div className="flex flex-wrap gap-1 mt-1.5 text-[11px] font-bold">
                        {AVATAR_START[avatar.id].strong.map((k) => (
                          <span
                            key={k}
                            className={`px-1.5 py-0.5 rounded-full border ${
                              selectedAvatar?.id === avatar.id
                                ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                                : "bg-emerald-500/20 border-emerald-300/50 text-emerald-100"
                            }`}
                          >
                            ✓ {STAT_META[k].goodDirection === "up" ? "High" : "Low"} {STAT_META[k].shortLabel}
                          </span>
                        ))}
                        {AVATAR_START[avatar.id].weak.map((k) => (
                          <span
                            key={k}
                            className={`px-1.5 py-0.5 rounded-full border ${
                              selectedAvatar?.id === avatar.id
                                ? "bg-rose-100 border-rose-400 text-rose-800"
                                : "bg-rose-500/20 border-rose-300/50 text-rose-100"
                            }`}
                          >
                            ✗ {STAT_META[k].goodDirection === "up" ? "Low" : "High"} {STAT_META[k].shortLabel}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
            {/* XP-fairness disclaimer — shown ONCE below the avatar grid so
                players see a clean per-avatar one-liner above and one shared
                reassurance below. Linter (avatar-missing-xp-fairness) reads
                this file to verify the "same XP" phrase is still present. */}
            <p className="text-purple-300/90 text-center text-[11px] mt-3">
              All characters earn the same XP, coins and rewards. Your Royal Advisor is chosen next.
            </p>
            <button
              ref={avatarContinueRef}
              onClick={handleAvatarNext}
              disabled={!selectedAvatar}
              className={`mt-4 w-full py-4 rounded-2xl font-bold text-lg transition-all duration-150 min-touch ${
                selectedAvatar
                  ? "bg-yellow-400 text-purple-900 shadow-lg active:scale-95"
                  : "bg-white/10 text-white/40 cursor-not-allowed"
              }`}
            >
              Continue →
            </button>
          </motion.div>
        )}

        {/* ── Step 3: Royal Advisor ────────────────────────────────── */}
        {step === "advisor" && (
          <motion.div
            key="advisor"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="bg-white/15 backdrop-blur-md rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-white/25 relative z-10"
          >
            <button onClick={() => setStep("avatar")} className="text-purple-200 text-sm mb-3 flex items-center gap-1 py-1 min-touch">
              ← Back
            </button>
            <h2 className="text-white text-2xl font-bold text-center mb-1">Pick your Royal Advisor</h2>
            <p className="text-purple-100 text-center text-sm leading-snug mb-4">
              Your guide comments after every choice, out loud if your sound is on.
              Pick the voice you'd rather hear.
            </p>
            <div className="flex flex-col gap-3">
              {ROYAL_ADVISOR_IDS.map((id) => {
                const adv = ROYAL_ADVISORS[id];
                // Task #27 — preview pool is age-band aware so the line
                // the player hears matches what they'll hear in-game.
                // selectedAge is guaranteed set by step 1 before reaching
                // this step, but fall back defensively to the Builder pool.
                const samples = getAdvisorSamples(adv, selectedAge);
                return (
                  <div
                    key={id}
                    className="rounded-2xl border-2 bg-white/10 border-white/30 text-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => handleAdvisorPick(id)}
                      className="w-full p-4 text-left flex items-start gap-4 transition-all duration-150 min-touch active:bg-white/25 active:scale-[0.98]"
                      aria-label={`Choose ${adv.name} as your Royal Advisor`}
                    >
                      <div className="text-4xl select-none shrink-0" aria-hidden>
                        {adv.portraitEmoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-lg leading-tight text-white">
                          {adv.name}
                        </div>
                        <div className="text-sm mt-0.5 leading-snug text-purple-200">
                          {adv.intro}
                        </div>
                      </div>
                    </button>
                    <div className="px-4 pb-3 -mt-1">
                      <AdvisorVoicePreview
                        lines={samples}
                        advisorName={adv.name}
                        advisorId={id}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-purple-300/80 text-center text-[11px] mt-3">
              Tap an advisor to pick, or tap 🔊 to hear their voice.
              You can swap any time from Settings.
            </p>
          </motion.div>
        )}

        {/* ── Step 4: Welcome / Quick Facts ────────────────────────── */}
        {step === "welcome" && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="bg-white/15 backdrop-blur-md rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-white/25 relative z-10"
          >
            <button onClick={() => setStep("advisor")} className="text-purple-200 text-sm mb-3 flex items-center gap-1 py-1 min-touch">
              ← Back
            </button>

            <div className="text-center mb-5">
              <div className="text-4xl mb-2 select-none">🎉</div>
              <h2 className="text-white text-2xl font-black">You're in!</h2>
              <p className="text-purple-200 text-sm mt-1">Here's how the game works:</p>
            </div>

            <div className="flex flex-col gap-3 mb-5">
              {quickFacts.map((fact) => (
                <QuickFactCard key={fact.label} icon={fact.icon} label={fact.label} text={fact.text} />
              ))}
            </div>

            {/* Your Starting Kingdom — moved here from the dashboard so new
                players see the framing in flow before tapping into the game. */}
            <div className="bg-purple-500/15 border border-purple-400/30 rounded-2xl p-3.5 mb-4">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-base select-none">🏁</span>
                <div className="text-white text-xs font-bold uppercase tracking-wider">
                  Your Starting Kingdom
                </div>
              </div>
              <p className="text-purple-100 text-xs leading-relaxed">
                Every new player starts with a small financial kingdom. Your character sets your starting stats. Your goal is to strengthen your kingdom by building savings, managing debt, investing wisely, growing business income, and preparing for random GamiFynancial events.
              </p>
            </div>

            <div className="bg-yellow-400/15 border border-yellow-400/30 rounded-2xl p-3 mb-5 text-center">
              <p className="text-yellow-200 text-sm font-semibold">
                🏗️ A short tutorial gives you your first building.
              </p>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleStart}
              className="w-full py-4 rounded-2xl font-black text-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-900 shadow-lg min-touch"
            >
              🚀 Start my kingdom!
            </motion.button>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
