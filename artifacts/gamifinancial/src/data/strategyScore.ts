import type { KingdomStats } from "./kingdomStats";

export interface StrategyDimension {
  key: "stability" | "risk" | "growth" | "resilience" | "decisions";
  label: string;
  emoji: string;
  score: number; // 0–100
  insight: string;
}

export interface StrategyScore {
  total: number;
  grade: string;
  gradeColor: string;
  headline: string;
  dimensions: StrategyDimension[];
}

/**
 * Score the player on 5 dimensions every 5 turns.
 * Reward thoughtful play (low risk + high resilience) — not just gains.
 */
export function computeStrategyScore(stats: KingdomStats): StrategyScore {
  // Stability — savings + cash, penalised by debt
  const stability = clamp(((stats.savings + stats.cash) / 2) - stats.debt * 0.4 + 20);

  // Risk management — inverse of risk, bonus if cash buffer high
  const riskMgmt = clamp(100 - stats.risk + (stats.cash > 50 ? 8 : 0));

  // Growth — investment + business income
  const growth = clamp((stats.investment + stats.business) / 2 + 10);

  // Resilience — health, savings, low debt
  const resilience = clamp((stats.health + stats.savings + (100 - stats.debt)) / 3);

  // Decision quality — citizen mood + opportunity, with a stability tie-in
  const decisions = clamp((stats.mood + stats.opportunity) / 2 + (stability - 50) * 0.2);

  const total = Math.round((stability + riskMgmt + growth + resilience + decisions) / 5);

  const dimensions: StrategyDimension[] = [
    {
      key: "stability",
      label: "Financial Stability",
      emoji: "🏛️",
      score: Math.round(stability),
      insight: stability > 65
        ? "Your kingdom's foundation is strong — savings and cash are healthy."
        : stability > 40
          ? "Decent footing, but a bit more savings or less debt would help."
          : "Your foundation is shaky — focus on building cash and cutting debt.",
    },
    {
      key: "risk",
      label: "Risk Management",
      emoji: "🛡️",
      score: Math.round(riskMgmt),
      insight: riskMgmt > 65
        ? "You're managing risk well — your kingdom can handle surprises."
        : riskMgmt > 40
          ? "Risk is creeping up. Consider safer choices or a bigger cash buffer."
          : "High risk + low buffer = fragile kingdom. Time to play more defense.",
    },
    {
      key: "growth",
      label: "Growth",
      emoji: "📈",
      score: Math.round(growth),
      insight: growth > 65
        ? "Investments and business income are growing nicely."
        : growth > 40
          ? "Growth is steady. Reinvesting profits could speed it up."
          : "Growth is slow — consider investing or building business income.",
    },
    {
      key: "resilience",
      label: "Resilience",
      emoji: "💪",
      score: Math.round(resilience),
      insight: resilience > 65
        ? "Your kingdom can absorb shocks — health and savings are solid."
        : resilience > 40
          ? "Some resilience, but a big shock could hurt. Build reserves."
          : "Low resilience — you're one bad event from real trouble.",
    },
    {
      key: "decisions",
      label: "Decision Quality",
      emoji: "🧠",
      score: Math.round(decisions),
      insight: decisions > 65
        ? "Your citizens are happy and your kingdom is opportunity-rich. Strong calls."
        : decisions > 40
          ? "Mixed results. Look for choices that lift mood AND opportunity."
          : "Tough turns. Try balancing short-term comfort with long-term smart moves.",
    },
  ];

  let grade: string;
  let gradeColor: string;
  let headline: string;
  if (total >= 85) {
    grade = "Money Royalty 👑";
    gradeColor = "text-yellow-300";
    headline = "Outstanding! Your kingdom is thriving.";
  } else if (total >= 70) {
    grade = "Wise Ruler 🏆";
    gradeColor = "text-emerald-300";
    headline = "Strong play! Your kingdom is in great shape.";
  } else if (total >= 55) {
    grade = "Steady Hand 📊";
    gradeColor = "text-blue-300";
    headline = "Solid effort. A few smart tweaks could lift you higher.";
  } else if (total >= 40) {
    grade = "Learning Sovereign 🌱";
    gradeColor = "text-orange-300";
    headline = "You're learning! Try balancing risk and growth more carefully.";
  } else {
    grade = "Crown in Crisis 🆘";
    gradeColor = "text-rose-300";
    headline = "Tough run. Build cash, cut debt, and lower your risk.";
  }

  return { total, grade, gradeColor, headline, dimensions };
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, n));
}
