/**
 * User preferences — global mute toggle and reduced-motion helper.
 *
 * Both values are persisted to LocalStorage so they survive a page refresh.
 * The mute toggle is exposed via a small subscribe API so the header widget
 * and audio service can stay in sync without a full React Context.
 */

const MUTE_KEY = "gamifinancial:audioMuted";

type Listener = (muted: boolean) => void;
const listeners = new Set<Listener>();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readMuted(): boolean {
  if (!isBrowser()) return false;
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

let cachedMuted: boolean = readMuted();

export function isAudioMuted(): boolean {
  return cachedMuted;
}

export function setAudioMuted(muted: boolean): void {
  cachedMuted = muted;
  if (isBrowser()) {
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch {
      // Quota / disabled storage — preference still applies in-memory.
    }
  }
  for (const fn of listeners) fn(muted);
}

export function toggleAudioMuted(): boolean {
  setAudioMuted(!cachedMuted);
  return cachedMuted;
}

/** Subscribe to mute changes. Returns an unsubscribe fn. */
export function subscribeAudioMuted(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * True when the user has set the OS-level "reduce motion" preference.
 * Animation code should branch to a shorter / particle-free variant when
 * this returns true. Safe to call during SSR (returns false).
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * Best-effort device haptic. iOS Safari restricts the Vibration API and will
 * silently no-op; Android Chrome and most desktop browsers honor it. Always
 * gated by the global mute toggle so a player who muted audio also stops
 * unexpected buzzes.
 */
export function lightHaptic(durationMs: number = 20): void {
  if (cachedMuted) return;
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & { vibrate?: (pattern: number | number[]) => boolean };
  if (typeof nav.vibrate !== "function") return;
  try {
    nav.vibrate(Math.max(0, Math.min(50, Math.round(durationMs))));
  } catch {
    // Best-effort only.
  }
}
