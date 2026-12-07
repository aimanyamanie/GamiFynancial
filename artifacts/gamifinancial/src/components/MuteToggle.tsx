import { useEffect, useState } from "react";
import {
  isAudioMuted,
  subscribeAudioMuted,
  toggleAudioMuted,
} from "../services/userPreferences";

/** Header chip that mirrors and toggles the global mute preference. */
export function MuteToggle() {
  const [muted, setMuted] = useState<boolean>(() => isAudioMuted());
  useEffect(() => subscribeAudioMuted(setMuted), []);
  return (
    <button
      type="button"
      onClick={() => toggleAudioMuted()}
      aria-pressed={muted}
      aria-label={muted ? "Turn sound and music on" : "Mute sound and music"}
      title={muted ? "Sound off" : "Sound on"}
      className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 border border-white/15 active:bg-white/20 text-white text-base"
    >
      <span aria-hidden className="select-none">{muted ? "🔇" : "🔊"}</span>
    </button>
  );
}
