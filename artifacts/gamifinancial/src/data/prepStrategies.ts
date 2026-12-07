import type { KingdomStats, StatKey } from "./kingdomStats";
import { STAT_META } from "./kingdomStats";
import type { KingdomEvent } from "./kingdomEvents";

export type PrepStrategyId = "cash" | "debt" | "diversify" | "spend";

export interface PrepStrategy {
  id: PrepStrategyId;
  label: string;
  emoji: string;
  summary: string;
  description: string;
  /** Stat changes applied immediately when chosen. */
  immediateDelta: Partial<KingdomStats>;
  /** What this prep cushions against (or null if it amplifies shocks). */
  cushions: string | null;
  /** What this prep amplifies (or null). */
  amplifies: string | null;
  /** One-line educational takeaway. */
  realLifeTip: string;
  /** Card accent color class (Tailwind). */
  accent: string;
}

export const PREP_STRATEGIES: PrepStrategy[] = [
  {
    id: "cash",
    label: "Increase cash reserve",
    emoji: "💰",
    summary: "Build an emergency cushion",
    description:
      "Stash extra cash for surprise expenses. When a shock hits, you don't need to borrow.",
    // Tuned smaller so cash isn't a dominant strategy vs. the other three.
    immediateDelta: { cash: 6, savings: 4, mood: -5, health: 3, risk: -3, opportunity: 1 },
    cushions: "Surprise expenses, recessions, and energy shocks",
    amplifies: null,
    realLifeTip: "An emergency fund is the #1 habit financial planners recommend.",
    accent: "from-emerald-500/20 to-teal-500/15 border-emerald-400/40",
  },
  {
    id: "debt",
    label: "Pay down debt",
    emoji: "📉",
    summary: "Lighten what you owe",
    description:
      "Reduce debt before rates spike. Less interest means less pain when prices climb.",
    immediateDelta: { debt: -10, cash: -6, savings: -2, health: 6, mood: -2, risk: -5 },
    cushions: "Inflation spikes and rate hikes",
    amplifies: null,
    realLifeTip: "Paying down high-interest debt is one of the highest-return moves possible.",
    accent: "from-blue-500/20 to-indigo-500/15 border-blue-400/40",
  },
  {
    id: "diversify",
    label: "Diversify investments",
    emoji: "🧺",
    summary: "Spread your bets",
    description:
      "Don't put all eggs in one basket. A mixed portfolio softens market crashes.",
    immediateDelta: { investment: 6, cash: -4, opportunity: 6, risk: -5, mood: 2 },
    cushions: "Market crashes and single-asset wipeouts",
    amplifies: null,
    realLifeTip: "Diversified portfolios recover faster from downturns than concentrated ones.",
    accent: "from-purple-500/20 to-fuchsia-500/15 border-purple-400/40",
  },
  {
    id: "spend",
    label: "Spend on fun upgrades",
    emoji: "🎉",
    summary: "Live large right now",
    description:
      "A big mood boost today — but no safety buffer if a storm rolls in tomorrow.",
    immediateDelta: { mood: 14, health: -3, cash: -10, savings: -5, opportunity: 2, risk: 5 },
    cushions: null,
    amplifies: "Future shocks (no buffer to absorb them)",
    realLifeTip: "Lifestyle creep without saving is the silent wealth-killer.",
    accent: "from-amber-500/20 to-rose-500/15 border-amber-400/40",
  },
];

export function getPrepStrategy(id: PrepStrategyId): PrepStrategy {
  return PREP_STRATEGIES.find((p) => p.id === id)!;
}

// ─── Active prep state ────────────────────────────────────────────────────────

export interface ActivePrep {
  strategy: PrepStrategyId;
  /** Turns left before this preparation expires. */
  turnsRemaining: number;
}

// ─── Modifier engine ──────────────────────────────────────────────────────────

export type PrepModifierKind = "cushion" | "amplify";

export interface PrepModifierResult {
  strategy: PrepStrategyId;
  kind: PrepModifierKind;
  message: string;
  /** Stat keys whose deltas were modified. */
  affectedStats: StatKey[];
}

/**
 * Apply the active preparation's effect to an event's chosen delta. Cushions
 * reduce relevant negative impacts; "spend" amplifies negative impacts on
 * storm/warning events. Returns the new delta and a description of what
 * happened (or null if the prep didn't apply to this event).
 */
export function applyPrepModifier(
  delta: Partial<KingdomStats>,
  event: KingdomEvent,
  prep: ActivePrep | null
): { modifiedDelta: Partial<KingdomStats>; result: PrepModifierResult | null } {
  if (!prep) return { modifiedDelta: delta, result: null };

  const out: Partial<KingdomStats> = { ...delta };
  const affected: StatKey[] = [];
  let changed = false;
  const isShock = event.vibe === "storm" || event.vibe === "warning";

  // Helper: halve a negative value toward zero (e.g. -10 → -5).
  const halveNegative = (v: number) => Math.ceil(v / 2);
  // Helper: halve a positive value (e.g. +10 → +5).
  const halvePositive = (v: number) => Math.floor(v / 2);
  // Helper: amplify negative by 30% (e.g. -10 → -13). Floor so it gets *more* negative.
  const amplifyNegative = (v: number) => Math.max(-100, Math.floor(v * 1.3));
  // Helper: amplify positive by 30% (e.g. +10 → +13).
  const amplifyPositive = (v: number) => Math.min(100, Math.ceil(v * 1.3));

  if (prep.strategy === "cash") {
    // Cushion negative cash/savings/health/mood for personal, recession, energy events
    // (or any storm-vibe event).
    const cushionCats = ["personal", "recession", "energy"];
    if (cushionCats.includes(event.category) || event.vibe === "storm") {
      (["cash", "savings", "health", "mood"] as StatKey[]).forEach((k) => {
        const v = out[k];
        if (v !== undefined && v < 0) {
          const nv = halveNegative(v);
          if (nv !== v) {
            out[k] = nv;
            affected.push(k);
            changed = true;
          }
        }
      });
      if (changed) {
        return {
          modifiedDelta: out,
          result: {
            strategy: "cash",
            kind: "cushion",
            affectedStats: affected,
            message: "Your cash reserve cushioned the blow — losses cut in half.",
          },
        };
      }
    }
  }

  if (prep.strategy === "debt") {
    // Cushion inflation/rate-hike events: halve positive debt deltas, halve negative cash deltas.
    if (event.category === "inflation") {
      const dv = out.debt;
      if (dv !== undefined && dv > 0) {
        const nv = halvePositive(dv);
        if (nv !== dv) {
          out.debt = nv;
          affected.push("debt");
          changed = true;
        }
      }
      const cv = out.cash;
      if (cv !== undefined && cv < 0) {
        const nv = halveNegative(cv);
        if (nv !== cv) {
          out.cash = nv;
          affected.push("cash");
          changed = true;
        }
      }
      if (changed) {
        return {
          modifiedDelta: out,
          result: {
            strategy: "debt",
            kind: "cushion",
            affectedStats: affected,
            message: "Lower debt softened the rate-hike pain.",
          },
        };
      }
    }
  }

  if (prep.strategy === "diversify") {
    // Cushion negative investment deltas on market events.
    if (event.category === "market") {
      const iv = out.investment;
      if (iv !== undefined && iv < 0) {
        const nv = halveNegative(iv);
        if (nv !== iv) {
          out.investment = nv;
          affected.push("investment");
          changed = true;
        }
      }
      if (changed) {
        return {
          modifiedDelta: out,
          result: {
            strategy: "diversify",
            kind: "cushion",
            affectedStats: affected,
            message: "Diversification softened the market drop.",
          },
        };
      }
    }
  }

  if (prep.strategy === "spend") {
    // Amplify any adverse impact on shock (storm/warning) events. "Adverse"
    // depends on each stat's goodDirection: a stat going the wrong way (cash
    // down, debt up, risk up, etc.) gets pushed 30% further in that direction.
    if (isShock) {
      (Object.keys(out) as StatKey[]).forEach((k) => {
        const v = out[k];
        if (v === undefined || v === 0) return;
        const goodDir = STAT_META[k].goodDirection;
        const adverseDown = goodDir === "up" && v < 0;   // good-when-up stat decreasing
        const adverseUp = goodDir === "down" && v > 0;   // good-when-down stat increasing
        if (!adverseDown && !adverseUp) return;
        const nv = adverseDown ? amplifyNegative(v) : amplifyPositive(v);
        if (nv !== v) {
          out[k] = nv;
          affected.push(k);
          changed = true;
        }
      });
      if (changed) {
        return {
          modifiedDelta: out,
          result: {
            strategy: "spend",
            kind: "amplify",
            affectedStats: affected,
            message: "No buffer left — the shock hit harder than it had to.",
          },
        };
      }
    }
  }

  return { modifiedDelta: delta, result: null };
}

// ─── Spacing config ───────────────────────────────────────────────────────────

/** A new prep moment appears every PREP_MIN..PREP_MAX turns. */
export const PREP_MIN_GAP = 3;
export const PREP_MAX_GAP = 5;
/** How many turns an active prep stays in effect after being chosen. */
export const PREP_DURATION = 4;

/** Pick a random gap (inclusive) for the next prep. */
export function rollNextPrepGap(): number {
  const range = PREP_MAX_GAP - PREP_MIN_GAP + 1;
  return PREP_MIN_GAP + Math.floor(Math.random() * range);
}
