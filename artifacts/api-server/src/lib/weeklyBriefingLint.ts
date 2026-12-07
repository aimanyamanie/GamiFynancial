/**
 * Task #43 — server-side post-AI lint for real-world weekly briefing copy.
 *
 * Mirrors the client-side `contentLinter.ts` ban list and adds two extra
 * filters specific to AI-rewritten copy:
 *
 *  1. Publisher byline names ("Reuters", "Bloomberg", etc.) — the game
 *     client does not display publishers as editorial content; it only
 *     shows the hostname. Any publisher name leaking into the headline
 *     would imply unauthorized re-publication.
 *  2. Politics / violence / partisan terms — the game is rated 10–20 and
 *     non-political (per `replit.md`). Any of these words is a hard reject.
 *
 * Fatal violations cause the fetcher to discard the AI rewrite (one retry
 * is attempted upstream). Non-fatal warnings (e.g. headline length) are
 * collected and stored on the row for the reviewer screen.
 */

/** Tier words — must match the client's `BANNED_TIER_WORDS` list. */
const BANNED_TIER_WORDS: readonly string[] = [
  "rare",
  "ultra-rare",
  "ultra rare",
  "epic",
  "legendary",
  "mythic",
  "mythical",
  "exotic",
];

/** Publisher / outlet bylines — banned in headline copy. */
const BANNED_PUBLISHER_NAMES: readonly string[] = [
  "reuters",
  "bloomberg",
  "associated press",
  " ap ",
  "(ap)",
  "afp",
  "the new york times",
  "nytimes",
  "wall street journal",
  "wsj",
  "cnbc",
  "cnn",
  "fox news",
  "fox business",
  "msnbc",
  "bbc",
  "guardian",
  "washington post",
  "financial times",
  "ft.com",
  "axios",
  "politico",
  "huffpost",
  "buzzfeed",
];

/** Politics + violence + partisan language — hard rejects. */
const BANNED_TOPIC_WORDS: readonly string[] = [
  "democrat",
  "democratic party",
  "republican",
  "gop",
  "trump",
  "biden",
  "harris",
  "obama",
  "putin",
  "xi jinping",
  "war",
  "killed",
  "shooting",
  "shot dead",
  "bomb",
  "bombing",
  "missile",
  "attack",
  "terror",
  "terrorist",
  "assassin",
  "murder",
  "rape",
  "abortion",
  "gun control",
  "lgbtq",
  "transgender",
  "immigration raid",
  "deport",
  "ice raid",
  "drug overdose",
];

const HEADLINE_MAX_CHARS = 140;

export type LintSeverity = "fatal" | "warning";

export interface LintFinding {
  severity: LintSeverity;
  band: "10-13" | "14-17" | "18-20" | "all";
  reason: string;
}

export interface LintResult {
  fatal: LintFinding[];
  warnings: LintFinding[];
}

function caseInsensitiveContains(haystack: string, needle: string): boolean {
  if (!needle) return false;
  if (needle.startsWith(" ") || needle.endsWith(" ") || /[()]/.test(needle)) {
    // Treat as a literal substring (already padded for word-isolation).
    return haystack.toLowerCase().includes(needle);
  }
  // Word-boundary match for plain single words.
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
}

function lintOne(
  band: "10-13" | "14-17" | "18-20",
  text: string,
  out: LintResult,
): void {
  if (!text || !text.trim()) {
    out.fatal.push({ severity: "fatal", band, reason: "empty headline" });
    return;
  }
  if (text.length > HEADLINE_MAX_CHARS) {
    out.warnings.push({
      severity: "warning",
      band,
      reason: `length ${text.length} > ${HEADLINE_MAX_CHARS}`,
    });
  }
  for (const w of BANNED_TIER_WORDS) {
    if (caseInsensitiveContains(text, w))
      out.fatal.push({
        severity: "fatal",
        band,
        reason: `banned tier word: ${w}`,
      });
  }
  for (const w of BANNED_PUBLISHER_NAMES) {
    if (caseInsensitiveContains(text, w))
      out.fatal.push({
        severity: "fatal",
        band,
        reason: `banned publisher byline: ${w.trim()}`,
      });
  }
  for (const w of BANNED_TOPIC_WORDS) {
    if (caseInsensitiveContains(text, w))
      out.fatal.push({
        severity: "fatal",
        band,
        reason: `banned topic word: ${w}`,
      });
  }
  // Look for URLs / emails — AI sometimes regurgitates source URLs.
  if (/https?:\/\//i.test(text)) {
    out.fatal.push({
      severity: "fatal",
      band,
      reason: "headline contains a URL",
    });
  }
  if (/\S+@\S+\.\S+/.test(text)) {
    out.fatal.push({
      severity: "fatal",
      band,
      reason: "headline contains an email address",
    });
  }
}

export interface HeadlinePerBand {
  "10-13": string;
  "14-17": string;
  "18-20": string;
}

export function lintHeadlinePerBand(h: HeadlinePerBand): LintResult {
  const result: LintResult = { fatal: [], warnings: [] };
  lintOne("10-13", h["10-13"], result);
  lintOne("14-17", h["14-17"], result);
  lintOne("18-20", h["18-20"], result);

  // Reject identical headlines across bands — the whole point of 3-band copy
  // is that the vocabulary actually adapts.
  const uniq = new Set([h["10-13"], h["14-17"], h["18-20"]].map((s) => s.trim().toLowerCase()));
  if (uniq.size < 3) {
    result.fatal.push({
      severity: "fatal",
      band: "all",
      reason: "headlines must differ across all three age bands",
    });
  }
  return result;
}

export function isFatal(r: LintResult): boolean {
  return r.fatal.length > 0;
}
