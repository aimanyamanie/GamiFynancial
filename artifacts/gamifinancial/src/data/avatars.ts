import { INITIAL_STATS, STAT_META, type KingdomStats, type StatKey } from "./kingdomStats";

export interface Avatar {
  id: string;
  name: string;
  emoji: string;
  description: string;
  color: string;
}

/**
 * Revision 15 (November 29, 2026): characters start the kingdom with different
 * stats. Each has two strengths and two weaknesses that cancel out: counting Debt
 * and Risk the other way round (lower is better), every starting kingdom adds up to
 * the same total, so no character is stronger overall. XP, coins and rewards are
 * the same for everyone. Changes are relative to INITIAL_STATS.
 */
export const AVATAR_START: Record<string, { delta: Partial<Record<StatKey, number>>; strong: StatKey[]; weak: StatKey[]; teaches: string }> = {
  wizard: {
    delta: { investment: 15, opportunity: 5, cash: -10, mood: -10 },
    strong: ["investment", "opportunity"],
    weak: ["cash", "mood"],
    teaches: "Investing pays later but leaves less to spend and enjoy now.",
  },
  ranger: {
    delta: { savings: 15, risk: -10, investment: -10, opportunity: -15 },
    strong: ["savings", "risk"],
    weak: ["investment", "opportunity"],
    teaches: "Playing safe protects you but misses chances.",
  },
  captain: {
    delta: { investment: 10, risk: -10, cash: -10, business: -10 },
    strong: ["investment", "risk"],
    weak: ["cash", "business"],
    teaches: "Spreading money out lowers risk but brings in less now.",
  },
  builder: {
    delta: { business: 20, opportunity: 5, risk: 15, savings: -10 },
    strong: ["business", "opportunity"],
    weak: ["risk", "savings"],
    teaches: "Big income comes with big risk and thin savings.",
  },
  analyst: {
    delta: { debt: -10, cash: 5, mood: -10, opportunity: -5 },
    strong: ["debt", "cash"],
    weak: ["mood", "opportunity"],
    teaches: "Careful with numbers, but less fun and slower to grab chances.",
  },
};

/**
 * Avatar description template (enforced by content linter):
 *   "<one-sentence personality>. <one-sentence preference>. Earns the same XP as every other avatar."
 * Maximum 35 words. The XP-fairness sentence must appear verbatim so the
 * linter can find it (case-insensitive substring "same xp").
 *
 * Avatars grant no gameplay bonuses, extra XP or extra coins. Since revision 15
 * they set different (balanced) starting stats: see AVATAR_START.
 * Originally they were cosmetic only: The `description` field is a personality label shown in the
 * picker so players can pick one whose vibe matches them, with no fear of
 * picking a "weaker" character.
 */
/** Starting stats for a new kingdom with this character (Revision 15). */
export function startingStatsFor(avatarId: string | null | undefined): KingdomStats {
  const out = { ...INITIAL_STATS };
  const d = (avatarId && AVATAR_START[avatarId]?.delta) || {};
  (Object.keys(d) as StatKey[]).forEach((k) => {
    out[k] = Math.max(0, Math.min(100, out[k] + (d[k] ?? 0)));
  });
  return out;
}

/** Sum of starting stats where higher is always better (Debt and Risk counted as 100 − value). */
export function kingdomStrength(stats: KingdomStats): number {
  return (Object.keys(stats) as StatKey[]).reduce(
    (n, k) => n + (STAT_META[k].goodDirection === "up" ? stats[k] : 100 - stats[k]),
    0,
  );
}

export const AVATARS: Avatar[] = [
  {
    id: "wizard",
    name: "Patient Investor",
    emoji: "🌳",
    description: "Plants coins today, harvests forests tomorrow.",
    color: "from-purple-400 to-violet-600",
  },
  {
    id: "ranger",
    name: "Risk Ranger",
    emoji: "🛡️",
    description: "Saves first, sleeps better, panics never.",
    color: "from-emerald-400 to-teal-600",
  },
  {
    id: "captain",
    name: "Fund Captain",
    emoji: "🧑‍✈️",
    description: "Spreads bets like sails — no single wave sinks you.",
    color: "from-blue-400 to-cyan-600",
  },
  {
    id: "builder",
    name: "Startup Builder",
    emoji: "🚀",
    description: "Earns it before they can spend it.",
    color: "from-orange-400 to-rose-600",
  },
  {
    id: "analyst",
    name: "AI Analyst",
    emoji: "🤖",
    description: "Reads the numbers, then makes the move.",
    color: "from-slate-400 to-indigo-600",
  },
];

export type AgeBand = "10-13" | "14-17" | "18-20";

export interface AgeBandMeta {
  id: AgeBand;
  label: string;
  description: string;
  modeName: string;
  modeIcon: string;
  modeBadgeClass: string; // Tailwind classes for the badge chip
  modeTagline: string;
}

export const AGE_BANDS: AgeBandMeta[] = [
  {
    id: "10-13",
    label: "10–13",
    description: "Junior Money Maker",
    modeName: "Explorer Mode",
    modeIcon: "🌱",
    modeBadgeClass: "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30",
    modeTagline: "Saving, needs vs wants & business basics",
  },
  {
    id: "14-17",
    label: "14–17",
    description: "Teen Finance Pro",
    modeName: "Builder Mode",
    modeIcon: "🏗️",
    modeBadgeClass: "bg-blue-500/20 text-blue-300 border border-blue-400/30",
    modeTagline: "Investing, business, macro & fund management",
  },
  {
    id: "18-20",
    label: "18–20",
    description: "Young Money Master",
    modeName: "Analyst Mode",
    modeIcon: "📊",
    modeBadgeClass: "bg-violet-500/20 text-violet-300 border border-violet-400/30",
    modeTagline: "Advanced finance, ratios, NPV & strategy",
  },
];

/** Convenience lookup: AgeBand → metadata */
export function getAgeBandMeta(ageBand: AgeBand | null): AgeBandMeta | null {
  return AGE_BANDS.find((b) => b.id === ageBand) ?? null;
}
