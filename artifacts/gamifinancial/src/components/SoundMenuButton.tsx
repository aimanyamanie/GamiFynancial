import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { isAudioMuted, setAudioMuted, subscribeAudioMuted } from "../services/userPreferences";
import { getMusicVolume, isMusicOn, setMusicOn, setMusicVolume, subscribeMusicOn } from "../services/music";
import { getSfxVolume, playSfx, setSfxVolume } from "../services/audio";
import { isAdvisorVoiceOn, isVoiceSupported, setAdvisorVoiceOn, subscribeAdvisorVoice } from "../services/voice";

/**
 * Revision 10: the header speaker opens one Sound & music panel (mute everything,
 * background music on/off and volume, sound-effects volume) instead of only muting.
 */
export function SoundMenuButton() {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => isAudioMuted());
  const [musicOn, setOn] = useState<boolean>(() => isMusicOn());
  const [music, setMusic] = useState<number>(() => Math.round(getMusicVolume() * 100));
  const [sfx, setSfx] = useState<number>(() => Math.round(getSfxVolume() * 100));
  const [voiceOn, setVoiceOn] = useState<boolean>(() => isAdvisorVoiceOn());
  useEffect(() => {
    const a = subscribeAudioMuted(setMuted);
    const b = subscribeMusicOn(setOn);
    const c = subscribeAdvisorVoice(() => setVoiceOn(isAdvisorVoiceOn()));
    return () => {
      a();
      b();
      c();
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const icon = muted ? "🔇" : "🔊";
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Sound and music settings"
        title="Sound & music"
        className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 border border-white/15 active:bg-white/20 text-white text-base"
      >
        <span aria-hidden className="select-none">{icon}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            key="sound-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center p-3 pt-20"
            onClick={() => setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Sound and music"
              initial={{ y: -12 }}
              animate={{ y: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-gradient-to-br from-indigo-950 via-purple-950 to-violet-950 border border-white/15 p-4 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-white font-black text-base">🎵 Sound &amp; music</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close sound settings"
                  className="text-purple-200 text-sm min-touch px-2"
                >
                  ✕
                </button>
              </div>

              <Row label="Mute everything">
                <Pill on={muted} onText="Muted" offText="Off" onClick={() => setAudioMuted(!muted)} />
              </Row>

              <div className={muted ? "opacity-40 pointer-events-none space-y-4" : "space-y-4"}>
                {isVoiceSupported() && (
                  <Row label="Advisor voice">
                    <Pill on={voiceOn} onText="On" offText="Off" onClick={() => setAdvisorVoiceOn(!voiceOn)} />
                  </Row>
                )}
                <Row label="Background music">
                  <Pill on={musicOn} onText="On" offText="Off" onClick={() => setMusicOn(!musicOn)} />
                </Row>
                <Slider
                  label="Music volume"
                  value={music}
                  disabled={!musicOn}
                  onChange={(v) => {
                    setMusic(v);
                    setMusicVolume(v / 100);
                  }}
                />
                <Slider
                  label="Sound effects volume"
                  value={sfx}
                  onChange={(v) => {
                    setSfx(v);
                    setSfxVolume(v / 100);
                  }}
                  onRelease={() => playSfx("chime")}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-purple-100 text-sm font-semibold">{label}</span>
      {children}
    </div>
  );
}

function Pill({ on, onText, offText, onClick }: { on: boolean; onText: string; offText: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`text-xs font-black px-3.5 py-1.5 rounded-full min-touch ${
        on ? "bg-emerald-400/20 text-emerald-200 border border-emerald-300/40" : "bg-white/10 text-purple-200 border border-white/15"
      }`}
    >
      {on ? onText : offText}
    </button>
  );
}

function Slider({ label, value, disabled, onChange, onRelease }: {
  label: string; value: number; disabled?: boolean; onChange: (v: number) => void; onRelease?: () => void;
}) {
  return (
    <label className={`block ${disabled ? "opacity-50" : ""}`}>
      <span className="flex justify-between text-purple-100 text-sm font-semibold">
        <span>{label}</span>
        <span className="tabular-nums">{value}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onRelease}
        onKeyUp={onRelease}
        aria-label={label}
        className="w-full accent-amber-400 mt-1.5"
      />
    </label>
  );
}
