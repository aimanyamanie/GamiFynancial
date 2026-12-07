/**
 * Task #21 — Royal Advisor verdict scorer.
 *
 * Per-stat row colors on the consequence screen are literal (Cash -20 is
 * always red), which makes "spend cash to invest" look like a punishment.
 * This scorer grades the player's net choice on *strategic direction*
 * across the kingdom portfolio so the chip can nod, raise an eyebrow,
 * or shake when appropriate.
 *
 * Weights:
 *   savings / investment / business / opportunity ↑ → positive
 *   debt ↑ / risk ↑ (above threshold) → negative
 *   cash flux → neutral (it's just liquidity moving)
 *   health ↓ → always negative; mood ↓ → hard negative
 *
 * Pure function. Easy to unit-test or preview in a demo screen.
 */
import type { AppliedDelta } from "../data/kingdomEvents";
import type { RoyalAdvisor } from "../data/royalAdvisor";
import { getRoyalAdvisor } from "../data/royalAdvisor";

export type ChoiceVerdict = "nod" | "eyebrow" | "shake";

/** Risk ticks at or above this are penalized; small risk wobble is ignored. */
const RISK_PENALTY_THRESHOLD = 4;

/** Score bands. Above NOD threshold = nod, below SHAKE threshold = shake. */
const NOD_THRESHOLD = 6;
const SHAKE_THRESHOLD = -6;

export function scoreChoiceVerdict(deltas: AppliedDelta[]): ChoiceVerdict {
  let score = 0;
  for (const d of deltas) {
    const c = d.change;
    switch (d.key) {
      case "savings":
        score += c * 1.2;
        break;
      case "investment":
        score += c * 1.1;
        break;
      case "business":
        score += c * 1.0;
        break;
      case "opportunity":
        score += c * 0.8;
        break;
      case "debt":
        // Debt ↑ is bad; debt ↓ is good.
        score -= c * 1.1;
        break;
      case "risk":
        // Only penalize meaningful risk jumps; reward meaningful drops.
        if (c >= RISK_PENALTY_THRESHOLD) score -= c * 1.0;
        else if (c <= -RISK_PENALTY_THRESHOLD) score += -c * 1.0;
        break;
      case "mood":
        // Mood ↓ hits harder than mood ↑ rewards (asymmetric).
        score += c < 0 ? c * 1.5 : c * 0.6;
        break;
      case "health":
        // Health ↓ always counts negative; health ↑ is a clear positive.
        score += c * 1.3;
        break;
      case "cash":
        // Cash flux on its own is liquidity — neutral.
        break;
    }
  }
  if (score >= NOD_THRESHOLD) return "nod";
  if (score <= SHAKE_THRESHOLD) return "shake";
  return "eyebrow";
}

/**
 * Deterministic 32-bit hash of a string. Used to pick the verdict line
 * from a seed of `eventId + turn` so the same turn always shows the same
 * line (no flicker on re-render, but variety across the deck and turns).
 */
function hash32(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function pickVerdictLine(lines: readonly string[], seed: string): string {
  if (lines.length === 0) return "";
  const idx = hash32(seed) % lines.length;
  return lines[idx];
}

/**
 * Task #26 — verdict label parameterised by the player's chosen Royal
 * Advisor. Falls back to Magnus when no advisor is provided so legacy
 * call sites stay safe.
 */
export function verdictLabelFor(
  verdict: ChoiceVerdict,
  advisor?: RoyalAdvisor | null,
): string {
  const a = advisor ?? getRoyalAdvisor(null);
  switch (verdict) {
    case "nod":
      return `${a.name} nods`;
    case "eyebrow":
      return `${a.name} raises an eyebrow`;
    case "shake":
      return `${a.name} shakes ${a.pronounPossessive} head`;
  }
}

export const VERDICT_EMOJI: Record<ChoiceVerdict, string> = {
  nod: "👍",
  eyebrow: "🤨",
  shake: "👎",
};
