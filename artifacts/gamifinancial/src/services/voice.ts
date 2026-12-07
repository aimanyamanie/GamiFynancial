import { isAudioMuted, subscribeAudioMuted } from "./userPreferences";
import { duckMusic } from "./music";

// Revision 12 (November 29, 2026): the Royal Advisor reads lines aloud.
// Uses the speech voices built into the player's browser and device (Web Speech
// API): no audio files and no network. Each advisor gets an original character
// voice: Magnus is a deep, slow, older British man; Maeve is a crisp, older
// British (Scottish where available) woman. Voices differ by device, so each
// profile lists preferred voices and falls back to any English voice.

const VOICE_KEY = "gamifinancial:advisorVoiceOn";

type Profile = { prefer: RegExp[]; lang: RegExp; pitch: number; rate: number };

const PROFILES: Record<string, Profile> = {
  magnus: {
    prefer: [/UK English Male/i, /\bGeorge\b/i, /\bDaniel\b/i, /\bArthur\b/i, /\bRyan\b/i, /\bThomas\b/i, /male/i],
    lang: /^en[-_](GB|IE|AU)/i,
    pitch: 0.55,
    rate: 0.82,
  },
  maeve: {
    prefer: [/\bFiona\b/i, /UK English Female/i, /\bHazel\b/i, /\bSusan\b/i, /\bKate\b/i, /\bSerena\b/i, /\bMartha\b/i, /\bLibby\b/i, /female/i],
    lang: /^en[-_](GB|IE|scotland)/i,
    pitch: 0.85,
    rate: 0.86,
  },
};

let enabled = readEnabled();
const listeners = new Set<() => void>();

function readEnabled(): boolean {
  try {
    return window.localStorage.getItem(VOICE_KEY) !== "0";
  } catch {
    return true;
  }
}

export function isVoiceSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export function isAdvisorVoiceOn(): boolean {
  return enabled;
}

export function setAdvisorVoiceOn(on: boolean): void {
  enabled = on;
  try {
    window.localStorage.setItem(VOICE_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  if (!on) stopSpeaking();
  listeners.forEach((fn) => fn());
}

export function subscribeAdvisorVoice(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function pickVoice(profile: Profile): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  if (voices.length === 0) return null;
  for (const re of profile.prefer) {
    const v = voices.find((x) => re.test(x.name) && (profile.lang.test(x.lang) || /^en/i.test(x.lang)));
    if (v) return v;
  }
  return voices.find((v) => profile.lang.test(v.lang)) ?? voices[0];
}

/** Text as it should be spoken: no emoji, arrows or decorative quotes. */
export function speakable(text: string): string {
  return text
    // Speech engines spell out "Mm" as "M M": read "Mm-hm" as "uh-huh" and "Mm" as "hm".
    .replace(/\bMm-hm\b/gi, "uh-huh")
    .replace(/\bMm+\b/g, "Hm")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[→←▲▼↑↓·•]/g, " ")
    .replace(/[“”"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

let current: SpeechSynthesisUtterance | null = null;

function setVoice(u: SpeechSynthesisUtterance, v: SpeechSynthesisVoice | null): void {
  if (!v) return;
  try {
    u.voice = v;
  } catch {
    /* some browsers reject voices from a stale list; the language still applies */
  }
}

/** Read a line aloud in the advisor's voice. Replaces anything already being read. */
export function speakAsAdvisor(text: string, advisorIdOrName: string | null | undefined): void {
  if (!enabled || isAudioMuted() || !isVoiceSupported()) return;
  const clean = speakable(text);
  if (!clean) return;
  const key = (advisorIdOrName ?? "magnus").toLowerCase();
  const profile = PROFILES[key] ?? PROFILES.magnus;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  const v = pickVoice(profile);
  u.lang = v?.lang ?? "en-GB";
  setVoice(u, v);
  u.pitch = profile.pitch;
  u.rate = profile.rate;
  u.volume = 1;
  u.onstart = () => duckMusic(true);
  const done = () => {
    if (current === u) {
      current = null;
      duckMusic(false);
    }
  };
  u.onend = done;
  u.onerror = done;
  current = u;
  // Voices load asynchronously on first use in Chrome.
  if (synth.getVoices().length === 0) {
    let fired = false;
    const once = () => {
      if (fired || current !== u) return;
      fired = true;
      synth.removeEventListener("voiceschanged", once);
      const vv = pickVoice(profile);
      if (vv) {
        u.lang = vv.lang;
        setVoice(u, vv);
      }
      synth.speak(u);
    };
    synth.addEventListener("voiceschanged", once);
    window.setTimeout(once, 400);
  } else {
    synth.speak(u);
  }
}

export function stopSpeaking(): void {
  if (!isVoiceSupported()) return;
  current = null;
  window.speechSynthesis.cancel();
  duckMusic(false);
}

if (typeof window !== "undefined") {
  subscribeAudioMuted(() => {
    if (isAudioMuted()) stopSpeaking();
  });
  // Warm the voice list so the first line uses the right voice.
  if (isVoiceSupported()) window.speechSynthesis.getVoices();
}
