import { getAudioContext } from "./audio";
import { isAudioMuted, subscribeAudioMuted } from "./userPreferences";

// Background music (November 2026, post-pilot revision 8). An original, looping
// 8-bar tune synthesised with the Web Audio API: no audio files, nothing to license.
// Chords C – Am – F – G, 104 BPM, triangle-wave melody, soft bass and a light tick.
// It starts on the first tap (browsers block sound before a tap), stops when the
// game is muted, the music setting is off, or the tab is hidden, and stays quiet
// enough that sound effects sit on top of it.

const MUSIC_KEY = "gamifinancial:musicOn";
const BPM = 104;
const STEP = 60 / BPM / 2; // one eighth note, in seconds
const LOOKAHEAD = 0.3; // seconds scheduled ahead
const VOLUME_KEY = "gamifinancial:musicVolume";
// Revision 9: louder by default (about twice revision 8) and adjustable in Settings.
const DEFAULT_VOLUME = 0.8;

type Note = number | null; // MIDI note number, or a rest
// Eight bars of eight eighth-notes each.
const MELODY: Note[] = [
  76, 79, 84, 79, 76, null, 74, 76, // C
  72, 76, 81, 76, 72, null, 71, 72, // Am
  69, 72, 77, 72, 69, null, 67, 69, // F
  71, 74, 79, 74, 71, null, 74, null, // G
  79, 76, 72, 76, 79, null, 81, 79, // C
  76, 72, 69, 72, 76, null, 79, 76, // Am
  77, null, 81, 77, 72, null, 74, 76, // F
  74, null, 71, null, 67, null, null, null, // G
];
const BASS_ROOTS = [48, 45, 41, 43, 48, 45, 41, 43]; // C2.. per bar

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

let enabled = readEnabled();
let volume = readVolume();

function readVolume(): number {
  try {
    const v = parseFloat(window.localStorage.getItem(VOLUME_KEY) ?? "");
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : DEFAULT_VOLUME;
  } catch {
    return DEFAULT_VOLUME;
  }
}

export function getMusicVolume(): number {
  return volume;
}

export function setMusicVolume(v: number): void {
  volume = Math.min(1, Math.max(0, v));
  try {
    window.localStorage.setItem(VOLUME_KEY, String(volume));
  } catch {
    /* ignore */
  }
  const audio = getAudioContext();
  if (audio && master) master.gain.setTargetAtTime(ducked ? volume * 0.35 : volume, audio.currentTime, 0.05);
  refresh();
}
const listeners = new Set<(on: boolean) => void>();
let master: GainNode | null = null;
let timer: number | null = null;
let nextTime = 0;
let step = 0;
let initialised = false;

function readEnabled(): boolean {
  try {
    return window.localStorage.getItem(MUSIC_KEY) !== "0";
  } catch {
    return true;
  }
}

export function isMusicOn(): boolean {
  return enabled;
}

export function setMusicOn(on: boolean): void {
  enabled = on;
  try {
    window.localStorage.setItem(MUSIC_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn(on));
  refresh();
}

export function subscribeMusicOn(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function shouldPlay(): boolean {
  return enabled && volume > 0 && !isAudioMuted() && typeof document !== "undefined" && !document.hidden;
}

function voice(audio: AudioContext, out: AudioNode, freq: number, t: number, dur: number,
  type: OscillatorType, peak: number): void {
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

let noise: AudioBuffer | null = null;
function tick(audio: AudioContext, out: AudioNode, t: number, peak: number): void {
  if (!noise) {
    noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.05), audio.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = audio.createBufferSource();
  src.buffer = noise;
  const hp = audio.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 6000;
  const g = audio.createGain();
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  src.connect(hp).connect(g).connect(out);
  src.start(t);
  src.stop(t + 0.05);
}

function schedule(): void {
  const audio = getAudioContext();
  if (!audio || !master) return;
  while (nextTime < audio.currentTime + LOOKAHEAD) {
    const i = step % MELODY.length;
    const bar = Math.floor(i / 8);
    const note = MELODY[i];
    if (note !== null) voice(audio, master, midiHz(note), nextTime, STEP * 1.6, "triangle", 0.08);
    if (i % 4 === 0) voice(audio, master, midiHz(BASS_ROOTS[bar]), nextTime, STEP * 3.6, "sine", 0.14);
    if (i % 2 === 1) tick(audio, master, nextTime, 0.02);
    nextTime += STEP;
    step++;
  }
}

// Revision 12: lower the music while the Royal Advisor speaks.
let ducked = false;
function level(): number {
  return ducked ? volume * 0.35 : volume;
}
export function duckMusic(on: boolean): void {
  if (ducked === on) return;
  ducked = on;
  const audio = getAudioContext();
  if (audio && master) {
    master.gain.cancelScheduledValues(audio.currentTime);
    master.gain.setValueAtTime(master.gain.value, audio.currentTime);
    master.gain.linearRampToValueAtTime(level(), audio.currentTime + 0.25);
  }
}

// Revision 12: whether music is actually playing, so the first screen can show
// "tap for music" when the browser blocks sound before the first tap.
const playingListeners = new Set<() => void>();
export function isMusicPlaying(): boolean {
  return timer !== null;
}
export function subscribeMusicPlaying(fn: () => void): () => void {
  playingListeners.add(fn);
  return () => playingListeners.delete(fn);
}
function notifyPlaying(): void {
  playingListeners.forEach((fn) => fn());
}
/** True when music should play but the browser is waiting for a first tap. */
export function musicWaitingForTap(): boolean {
  return shouldPlay() && timer === null;
}

function start(): void {
  if (timer !== null) return;
  const audio = getAudioContext();
  if (!audio || audio.state !== "running") return;
  master = audio.createGain();
  master.gain.setValueAtTime(0, audio.currentTime);
  master.gain.linearRampToValueAtTime(level(), audio.currentTime + 1.5); // fade in
  master.connect(audio.destination);
  nextTime = audio.currentTime + 0.1;
  step = 0;
  schedule();
  timer = window.setInterval(schedule, 60);
  notifyPlaying();
}

function stop(): void {
  if (timer === null) return;
  window.clearInterval(timer);
  timer = null;
  notifyPlaying();
  const audio = getAudioContext();
  const m = master;
  master = null;
  if (audio && m) {
    m.gain.cancelScheduledValues(audio.currentTime);
    m.gain.setValueAtTime(m.gain.value, audio.currentTime);
    m.gain.linearRampToValueAtTime(0, audio.currentTime + 0.3); // fade out
    window.setTimeout(() => m.disconnect(), 400);
  }
}

function refresh(): void {
  if (!shouldPlay()) {
    stop();
    return;
  }
  const audio = getAudioContext();
  if (!audio) return;
  if (audio.state === "running") start();
  else audio.resume().then(() => shouldPlay() && start()).catch(() => {});
}

/** Call once when the game (not the pilot pages) mounts. */
export function initMusic(): void {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  subscribeAudioMuted(() => refresh());
  document.addEventListener("visibilitychange", refresh);
  const onGesture = () => refresh();
  window.addEventListener("pointerdown", onGesture, { passive: true });
  window.addEventListener("keydown", onGesture);
  // Revision 12: try to start straight away (allowed when the browser permits
  // autoplay, e.g. on a return visit); otherwise the first tap starts it.
  refresh();
}
