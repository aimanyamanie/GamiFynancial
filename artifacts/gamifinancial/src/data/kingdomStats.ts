// ─── Kingdom stats: the 9 living-kingdom metrics ─────────────────────────────
// Every stat is normalized to a 0–100 scale for clean dashboard rendering.
// Some stats represent "more is better" (health, cash, savings, mood, opportunity,
// investment, business). Two stats are "less is better" (debt, risk).

export type StatKey =
  | "health"
  | "cash"
  | "savings"
  | "debt"
  | "investment"
  | "business"
  | "risk"
  | "mood"
  | "opportunity";

export interface StatMeta {
  key: StatKey;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
  /** "up" = more is better, "down" = less is better */
  goodDirection: "up" | "down";
  /** Tailwind color classes for the bar fill */
  barClass: string;
}

export const STAT_META: Record<StatKey, StatMeta> = {
  health: {
    key: "health",
    label: "Kingdom Health",
    shortLabel: "Health",
    emoji: "❤️",
    description: "Overall strength of your kingdom. Higher is better.",
    goodDirection: "up",
    barClass: "from-rose-400 to-pink-500",
  },
  cash: {
    key: "cash",
    label: "Cash Reserve",
    shortLabel: "Cash",
    emoji: "💵",
    description: "Money available right now for emergencies or opportunities.",
    goodDirection: "up",
    barClass: "from-emerald-400 to-green-500",
  },
  savings: {
    key: "savings",
    label: "Savings Level",
    shortLabel: "Savings",
    emoji: "🏦",
    description: "Your safety cushion for future needs. Higher is better.",
    goodDirection: "up",
    barClass: "from-cyan-400 to-blue-500",
  },
  debt: {
    key: "debt",
    label: "Debt Level",
    shortLabel: "Debt",
    emoji: "📉",
    description: "Money owed. Lower is usually better.",
    goodDirection: "down",
    barClass: "from-orange-400 to-red-500",
  },
  investment: {
    key: "investment",
    label: "Investment Level",
    shortLabel: "Investment",
    emoji: "📈",
    description: "Long-term assets that can grow but may go up or down.",
    goodDirection: "up",
    barClass: "from-violet-400 to-purple-500",
  },
  business: {
    key: "business",
    label: "Business Income",
    shortLabel: "Business",
    emoji: "🏭",
    description: "Income from your side hustle or business activity.",
    goodDirection: "up",
    barClass: "from-amber-400 to-orange-500",
  },
  risk: {
    key: "risk",
    label: "Risk Level",
    shortLabel: "Risk",
    emoji: "⚠️",
    description: "How fragile your kingdom is during shocks. Lower is safer.",
    goodDirection: "down",
    barClass: "from-yellow-400 to-amber-500",
  },
  mood: {
    key: "mood",
    label: "Citizen Mood",
    shortLabel: "Mood",
    emoji: "😊",
    description: "How confident and happy your citizens feel.",
    goodDirection: "up",
    barClass: "from-pink-400 to-fuchsia-500",
  },
  opportunity: {
    key: "opportunity",
    label: "Opportunity Level",
    shortLabel: "Opportunity",
    emoji: "🌟",
    description: "How ready you are to take advantage of good events.",
    goodDirection: "up",
    barClass: "from-teal-400 to-cyan-500",
  },
};

/** Convenient ordered list for dashboard rendering. */
export const STAT_ORDER: StatKey[] = [
  "health",
  "cash",
  "savings",
  "debt",
  "investment",
  "business",
  "risk",
  "mood",
  "opportunity",
];

export type KingdomStats = Record<StatKey, number>;

export const INITIAL_STATS: KingdomStats = {
  health: 70,
  cash: 50,
  savings: 40,
  debt: 25,
  investment: 30,
  business: 30,
  risk: 30,
  mood: 60,
  opportunity: 50,
};

/** Clamp every stat into the 0–100 range. */
export function clampStats(stats: KingdomStats): KingdomStats {
  const out = { ...stats };
  (Object.keys(out) as StatKey[]).forEach((k) => {
    out[k] = Math.max(0, Math.min(100, Math.round(out[k])));
  });
  return out;
}

/**
 * Apply a partial delta to a stats object and clamp into [0, 100].
 *
 * If `floors` is provided, each entry raises the per-stat lower bound for
 * THIS application (so Temple T1's mood floor of 10 means a -30 mood swing
 * from 25 lands at 10, not 0). The 100 ceiling is unaffected. Stats not
 * in `floors` use the default 0 floor.
 *
 * Floors compose with deltas — a delta that would still leave the value
 * above the floor is unchanged; the floor only kicks in when the natural
 * clamp would have dipped below it.
 */
export function applyDelta(
  stats: KingdomStats,
  delta: Partial<KingdomStats>,
  floors?: Partial<Record<StatKey, number>>,
): KingdomStats {
  const next = { ...stats };
  (Object.keys(delta) as StatKey[]).forEach((k) => {
    next[k] = (next[k] ?? 0) + (delta[k] ?? 0);
  });
  const clamped = clampStats(next);
  if (!floors) return clamped;
  (Object.keys(floors) as StatKey[]).forEach((k) => {
    const floor = floors[k];
    if (typeof floor === "number" && clamped[k] < floor) {
      clamped[k] = Math.min(100, Math.max(0, Math.round(floor)));
    }
  });
  return clamped;
}

/** Color helper: returns red/green/amber based on value & direction. */
export function statTone(stat: StatKey, value: number): "good" | "warn" | "bad" {
  const meta = STAT_META[stat];
  // For "up" stats, low values are bad; for "down" stats, high values are bad.
  const effective = meta.goodDirection === "up" ? value : 100 - value;
  if (effective >= 60) return "good";
  if (effective >= 35) return "warn";
  return "bad";
}
