import { isAudioMuted } from "./userPreferences";
import { MAX_SFX_DURATION_MS } from "../config/designRules";

export type SfxName = "coin" | "coinAward" | "thud" | "chime";

// Revision 9: sound-effects volume (0–1), set from Settings → Sound & music.
const SFX_VOLUME_KEY = "gamifinancial:sfxVolume";
let sfxVolume = (() => {
  try {
    const v = parseFloat(window.localStorage.getItem(SFX_VOLUME_KEY) ?? "");
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
  } catch {
    return 1;
  }
})();
export function getSfxVolume(): number {
  return sfxVolume;
}
export function setSfxVolume(v: number): void {
  sfxVolume = Math.min(1, Math.max(0, v));
  try {
    window.localStorage.setItem(SFX_VOLUME_KEY, String(sfxVolume));
  } catch {
    /* ignore */
  }
}

let ctx: AudioContext | null = null;
/** Shared AudioContext (also used by the background music in services/music.ts). */
export function getAudioContext(): AudioContext | null {
  return getCtx();
}
function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
      .AudioContext ??
    (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try { ctx = new Ctor(); } catch { return null; }
  }
  return ctx;
}

// iOS Safari (and other mobile browsers) start the AudioContext in a
// "suspended" state until a user gesture explicitly resumes it. Without
// this, the very first SFX after page load — often fired from inside a
// React effect — is silently dropped. We install one-time
// pointerdown/touchstart/keydown listeners on window AT MODULE LOAD so
// they catch the very first gesture, even when that gesture is also the
// click that triggers playSfx(). The listeners share a single
// `unlockPromise` that resolves once `ctx.resume()` settles; playSfx()
// awaits that promise before scheduling oscillators, eliminating the
// race where the oscillator is started while the context is still
// suspended.
let unlocked = false;
let unlockPromise: Promise<void> | null = null;
let unlockResolve: (() => void) | null = null;
let listenersAttached = false;

function ensureUnlockPromise(): Promise<void> {
  if (unlocked) return Promise.resolve();
  if (!unlockPromise) {
    unlockPromise = new Promise<void>((resolve) => {
      unlockResolve = resolve;
    });
  }
  return unlockPromise;
}

/**
 * Try to resume the AudioContext. ONLY resolves the unlock promise and
 * detaches listeners on confirmed success — failures leave listeners
 * attached so the next user gesture gets another chance. This is the
 * key correctness guarantee: a failed resume() must not poison the
 * promise so that later legitimate playSfx() calls hang or schedule
 * against a still-suspended context.
 */
function attemptUnlock(): void {
  const audio = getCtx();
  if (!audio) return;
  if (audio.state === "running") {
    markUnlocked();
    return;
  }
  if (audio.state === "suspended") {
    audio.resume().then(() => {
      if (audio.state === "running") markUnlocked();
    }).catch(() => {
      // Leave listeners attached for the next gesture.
    });
  }
}

function markUnlocked(): void {
  if (unlocked) return;
  unlocked = true;
  detachListeners();
  unlockResolve?.();
  unlockResolve = null;
}

let unlockHandler: (() => void) | null = null;
function detachListeners(): void {
  if (!listenersAttached || !unlockHandler || typeof window === "undefined") return;
  window.removeEventListener("pointerdown", unlockHandler);
  window.removeEventListener("touchstart", unlockHandler);
  window.removeEventListener("keydown", unlockHandler);
  listenersAttached = false;
  unlockHandler = null;
}

function installUnlockListenersOnce(): void {
  if (typeof window === "undefined" || listenersAttached) return;
  ensureUnlockPromise();
  unlockHandler = (): void => {
    // Don't detach here — attemptUnlock() will detach only on success.
    attemptUnlock();
  };
  window.addEventListener("pointerdown", unlockHandler, { passive: true });
  window.addEventListener("touchstart", unlockHandler, { passive: true });
  window.addEventListener("keydown", unlockHandler);
  listenersAttached = true;
}

// Install at module load so the listener is armed before any React effect
// can race ahead. SSR-safe (guards `window`).
installUnlockListenersOnce();

interface ToneSpec {
  freq: number;
  endFreq?: number;
  durationMs: number;
  type: OscillatorType;
  gain: number;
}

const SFX_SPECS: Record<SfxName, ToneSpec> = {
  coin:  { freq: 1320, endFreq: 1760, durationMs: 180, type: "triangle", gain: 0.08 },
  // v3 Task C — short coin-clink for every awardCoins call. Slightly brighter
  // than "coin" so a stacked passive-income tick is distinguishable from a
  // mini-game pickup. ≤300ms per spec.
  coinAward: { freq: 1480, endFreq: 1980, durationMs: 220, type: "triangle", gain: 0.07 },
  thud:  { freq: 110,  endFreq: 60,   durationMs: 220, type: "sine",     gain: 0.18 },
  chime: { freq: 880,  endFreq: 1100, durationMs: 260, type: "sine",     gain: 0.06 },
};

function scheduleTone(audio: AudioContext, spec: ToneSpec): void {
  const dur = Math.min(spec.durationMs, MAX_SFX_DURATION_MS) / 1000;
  try {
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(spec.freq, now);
    if (spec.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(spec.endFreq, now + dur);
    }
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, spec.gain * sfxVolume), now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    // best-effort
  }
}

export function playSfx(name: SfxName): void {
  if (isAudioMuted() || sfxVolume === 0) return;
  const audio = getCtx();
  if (!audio) return;
  const spec = SFX_SPECS[name];
  // Fast path: context already running — schedule synchronously so
  // click-driven SFX have no perceptible latency.
  if (audio.state === "running") {
    scheduleTone(audio, spec);
    return;
  }
  // Slow path: context suspended. If playSfx() is itself called inside
  // a user gesture (the typical click case), nudge resume() — that call
  // counts as the gesture and will flip the state to "running". This
  // does NOT pre-emptively resolve the unlockPromise; markUnlocked()
  // does that only when the resume actually succeeds. The promise can
  // be resolved by either THIS resume call, the module-load listeners,
  // or a future playSfx call — whichever wins the race.
  const unlock = ensureUnlockPromise();
  if (audio.state === "suspended") {
    audio.resume().then(() => {
      if (audio.state === "running") markUnlocked();
    }).catch(() => {
      // Silent — listeners stay attached so the next gesture retries.
    });
  }
  unlock.then(() => {
    if (isAudioMuted()) return;
    if (audio.state !== "running") return;
    scheduleTone(audio, spec);
  });
}
