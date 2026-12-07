// ─── Types ────────────────────────────────────────────────────────────────────

export type AllocationPreset = "Safe" | "Balanced" | "Growth" | "Speculative";
export type MacroEventName =
  | "Inflation Storm"
  | "Recession Storm"
  | "Bull Market Sunshine"
  | "Rate Hike Thunder"
  | "Crypto Fog";

export interface PortfolioAllocation {
  stocks: number;
  bonds:  number;
  cash:   number;
  crypto: number;
}

export interface MacroEventData {
  name:            MacroEventName;
  icon:            string;
  description:     string;
  returns:         PortfolioAllocation;
  benchmarkReturn: number; // 60/40 benchmark (60% stocks, 40% bonds)
  color:           string;
}

// ─── Portfolio Presets ────────────────────────────────────────────────────────
// Allocations stored as whole numbers (e.g. 20 = 20%)

export const ALLOCATION_PRESETS: Record<AllocationPreset, PortfolioAllocation> = {
  Safe:        { stocks: 20, bonds: 50, cash: 30, crypto:  0 },
  Balanced:    { stocks: 50, bonds: 30, cash: 20, crypto:  0 },
  Growth:      { stocks: 70, bonds: 20, cash: 10, crypto:  0 },
  Speculative: { stocks: 50, bonds: 20, cash: 10, crypto: 20 },
};

// ─── Macro Events ─────────────────────────────────────────────────────────────
// Returns are fictional percentage points (e.g. -5 means −5%).
// Benchmark = 60% stocks + 40% bonds weighted return (for educational comparison).

export const MACRO_EVENTS: MacroEventData[] = [
  {
    name:        "Inflation Storm",
    icon:        "🌪️",
    description: "Prices rise fast. Cash and bonds lose purchasing power while stocks struggle and crypto tanks.",
    returns:     { stocks: -5, bonds: -2, cash: -3, crypto: -12 },
    benchmarkReturn: parseFloat((0.6 * -5 + 0.4 * -2).toFixed(2)), // -3.8
    color:       "from-red-500 to-orange-600",
  },
  {
    name:        "Recession Storm",
    icon:        "🌩️",
    description: "The economy contracts. Stocks and crypto fall hard, but bonds and cash hold up.",
    returns:     { stocks: -10, bonds: 4, cash: 1, crypto: -20 },
    benchmarkReturn: parseFloat((0.6 * -10 + 0.4 * 4).toFixed(2)), // -4.4
    color:       "from-slate-500 to-gray-700",
  },
  {
    name:        "Bull Market Sunshine",
    icon:        "☀️",
    description: "The economy booms! Stocks surge, crypto climbs, bonds hold steady.",
    returns:     { stocks: 8, bonds: 2, cash: 1, crypto: 12 },
    benchmarkReturn: parseFloat((0.6 * 8 + 0.4 * 2).toFixed(2)), // 5.6
    color:       "from-yellow-400 to-amber-500",
  },
  {
    name:        "Rate Hike Thunder",
    icon:        "⚡",
    description: "Central banks raise interest rates. Bonds and crypto crash. Cash earns more but stocks dip.",
    returns:     { stocks: -6, bonds: -8, cash: 3, crypto: -10 },
    benchmarkReturn: parseFloat((0.6 * -6 + 0.4 * -8).toFixed(2)), // -6.8
    color:       "from-blue-600 to-indigo-800",
  },
  {
    name:        "Crypto Fog",
    icon:        "🌫️",
    description: "Crypto markets collapse due to uncertainty. Stocks, bonds, and cash barely move.",
    returns:     { stocks: 2, bonds: 1, cash: 1, crypto: -25 },
    benchmarkReturn: parseFloat((0.6 * 2 + 0.4 * 1).toFixed(2)), // 1.6
    color:       "from-gray-500 to-slate-700",
  },
];

// ─── Explanation question (diversification concept) ───────────────────────────

export interface ExplanationOption {
  text: string;
  isCorrect: boolean;
}

export interface ExplanationQuestion {
  question:        string;
  options:         ExplanationOption[];
  correctFeedback: string;
  wrongFeedback:   string;
}

export const EXPLANATION_QUESTION: ExplanationQuestion = {
  question: "Why can owning only one asset be risky?",
  options: [
    { text: "Because one bad event can hurt the whole portfolio.", isCorrect: true  },
    { text: "Because different assets always go down together.",   isCorrect: false },
    { text: "Because having more assets costs more fees.",         isCorrect: false },
    { text: "Because one asset grows faster than many.",          isCorrect: false },
  ],
  correctFeedback:
    "Exactly right! When all your money is in one asset, a single bad event can wipe out your whole portfolio. Spreading across multiple assets (diversification) means no single event can destroy everything at once.",
  wrongFeedback:
    "Not quite. The real danger of owning only one asset is that a single bad event can hurt your entire portfolio at once. Spreading across stocks, bonds, cash, and other assets means a loss in one can be cushioned by gains or stability in others.",
};

// ─── Reflection question ──────────────────────────────────────────────────────

export const REFLECTION_QUESTION =
  "What would you change next time and why?";

// ─── Asset risk weights (for computing portfolio risk score 0–100) ────────────

const ASSET_RISK_WEIGHTS: PortfolioAllocation = {
  stocks: 70,
  bonds:  18,
  cash:   5,
  crypto: 95,
};

// ─── Decision Quality Score ───────────────────────────────────────────────────

export interface DecisionScoreBreakdown {
  diversification: { points: number; max: 25; feedback: string };
  riskControl:     { points: number; max: 25; feedback: string };
  outcome:         { points: number; max: 25; feedback: string };
  explanation:     { points: number; max: 25; feedback: string };
  total:      number;
  grade:      string;
  gradeColor: string;
}

// Table of risk-control points and feedback for all 4 × 5 combinations
type RCEntry = { pts: number; feedback: string };

const RISK_CONTROL_TABLE: Record<string, RCEntry> = {
  "Safe:Inflation Storm":
    { pts: 15, feedback: "Bonds and cash lose purchasing power in inflation. Holding more stocks can act as a hedge — being too safe has a cost here." },
  "Safe:Recession Storm":
    { pts: 25, feedback: "Perfect defensive play! Bonds rose and cash stayed steady in the recession. Safe portfolios shine when markets fall." },
  "Safe:Bull Market Sunshine":
    { pts: 12, feedback: "You stayed stable, but missed the big stock rally. Being too cautious has a cost — that's called opportunity cost." },
  "Safe:Rate Hike Thunder":
    { pts: 18, feedback: "Cash earned more when rates rose, but your large bond holding got crushed. Rate hikes are the Safe portfolio's hidden danger." },
  "Safe:Crypto Fog":
    { pts: 22, feedback: "Zero crypto meant zero damage from the crash. Sometimes the best move is knowing what NOT to own." },

  "Balanced:Inflation Storm":
    { pts: 18, feedback: "Your stock allocation softened the inflation blow on bonds and cash. Diversification doesn't eliminate risk — it manages it well." },
  "Balanced:Recession Storm":
    { pts: 20, feedback: "Solid play! Bonds cushioned the stock losses. A balanced portfolio handles recessions better than growth-heavy ones." },
  "Balanced:Bull Market Sunshine":
    { pts: 20, feedback: "Captured solid stock growth while staying cushioned. Not the top performer, but a reliable, steady climber." },
  "Balanced:Rate Hike Thunder":
    { pts: 16, feedback: "Bonds hurt you, but your diversification softened the blow. Rate hike environments are tough for everyone — you managed it decently." },
  "Balanced:Crypto Fog":
    { pts: 22, feedback: "Zero crypto exposure kept you safe from the crash while stocks and bonds held steady. Smart, balanced exposure." },

  "Growth:Inflation Storm":
    { pts: 10, feedback: "Even stocks can struggle during inflation. Heavy stock exposure wasn't enough to escape this storm." },
  "Growth:Recession Storm":
    { pts: 8, feedback: "Growth portfolios take hard hits in recessions. Heavy stocks mean heavy losses when markets contract." },
  "Growth:Bull Market Sunshine":
    { pts: 24, feedback: "Growth portfolios love bull markets! High stock exposure meant riding the wave up — near-perfect timing." },
  "Growth:Rate Hike Thunder":
    { pts: 15, feedback: "Low bond exposure helped you avoid the worst rate hike damage, though stocks still dipped. Lower bonds = less rate risk." },
  "Growth:Crypto Fog":
    { pts: 19, feedback: "No crypto meant no crash damage. Stocks gave a small gain and bonds held. Growth strategy worked fine here." },

  "Speculative:Inflation Storm":
    { pts: 8,  feedback: "Crypto crashed in the inflation panic and stocks fell too. High-volatility assets rarely help during inflation uncertainty." },
  "Speculative:Recession Storm":
    { pts: 6,  feedback: "The worst-case combo — stocks fell and crypto crashed sharply. Speculative assets tend to fall hardest when fear takes over." },
  "Speculative:Bull Market Sunshine":
    { pts: 20, feedback: "High risk paid off here! Stocks and crypto both climbed. Remember: what goes up fast can fall just as fast — enjoy but stay alert." },
  "Speculative:Rate Hike Thunder":
    { pts: 8,  feedback: "Rate hikes hit both bonds and crypto. Your speculative portfolio got squeezed on multiple fronts — understanding rate impact matters." },
  "Speculative:Crypto Fog":
    { pts: 5,  feedback: "20% crypto = maximum damage during a crypto crash. Speculative bets can backfire hard. Concentration in volatile assets is very risky." },
};

export function scoreDecision(
  preset: AllocationPreset,
  event: MacroEventData,
  totalReturn: number,
  answeredCorrectly: boolean
): DecisionScoreBreakdown {
  const alloc = ALLOCATION_PRESETS[preset];

  // ── 1. Diversification (25 pts) — based on asset spread quality ──────────
  const nonZeroAssets = [alloc.stocks, alloc.bonds, alloc.cash, alloc.crypto].filter((v) => v > 0).length;
  const maxWeight = Math.max(alloc.stocks, alloc.bonds, alloc.cash, alloc.crypto);

  let divPts: number;
  let divFeedback: string;
  if (maxWeight <= 50 && nonZeroAssets >= 3) {
    divPts = 25;
    divFeedback = "Excellent spread! No single asset dominates — this reduces the damage any one event can cause.";
  } else if (maxWeight <= 60) {
    divPts = 20;
    divFeedback = "Good spread with a slight lean. Consider balancing a bit more evenly to reduce concentration risk.";
  } else if (maxWeight <= 75) {
    divPts = 12;
    divFeedback = "One asset carries too much weight. If it has a bad day, you'll feel it hard — try spreading more evenly.";
  } else {
    divPts = 5;
    divFeedback = "Almost all your eggs are in one basket! Diversification is one of the most powerful shields in investing.";
  }

  // ── 2. Risk Control (25 pts) — preset × event combination ────────────────
  const rcKey = `${preset}:${event.name}`;
  const rc = RISK_CONTROL_TABLE[rcKey] ?? { pts: 15, feedback: "Every market event is a learning opportunity. Think about how your strategy fits different conditions." };

  // ── 3. Outcome (25 pts) — based on absolute return ────────────────────────
  let outcomePts: number;
  let outcomeFeedback: string;
  if (totalReturn >= 4) {
    outcomePts = 25;
    outcomeFeedback = `Outstanding! Your portfolio returned +${totalReturn.toFixed(2)}% — a strong positive result for this scenario.`;
  } else if (totalReturn >= 0) {
    outcomePts = 20;
    outcomeFeedback = `A positive return of +${totalReturn.toFixed(2)}% — solid outcome. In real life, even small gains compound over time.`;
  } else if (totalReturn >= -4) {
    outcomePts = 14;
    outcomeFeedback = `A small loss of ${totalReturn.toFixed(2)}% — manageable. In real life, small losses can be recovered over time with the right strategy.`;
  } else if (totalReturn >= -8) {
    outcomePts = 8;
    outcomeFeedback = `A loss of ${totalReturn.toFixed(2)}% stings. This shows why matching your portfolio to market conditions matters.`;
  } else {
    outcomePts = 3;
    outcomeFeedback = `A significant loss of ${totalReturn.toFixed(2)}%. This is where risk control and diversification really pay off — learn and adjust.`;
  }

  // ── 4. Explanation (25 pts) — quiz answer ─────────────────────────────────
  const explanationPts = answeredCorrectly ? 25 : 0;
  const explanationFeedback = answeredCorrectly
    ? "You correctly identified why concentration risk is dangerous — the foundation of smart portfolio building."
    : "Key insight: owning only one asset means one bad event affects everything. Spreading across multiple assets protects against this.";

  // ── Total ──────────────────────────────────────────────────────────────────
  const total = divPts + rc.pts + outcomePts + explanationPts;

  let grade: string;
  let gradeColor: string;
  if (total >= 88) {
    grade = "Outstanding Fund Manager! 🏆";
    gradeColor = "text-emerald-400";
  } else if (total >= 72) {
    grade = "Strong Investor! 💪";
    gradeColor = "text-green-400";
  } else if (total >= 55) {
    grade = "Good Effort! Keep Going! 📈";
    gradeColor = "text-yellow-400";
  } else if (total >= 38) {
    grade = "Keep Learning! 🌱";
    gradeColor = "text-orange-400";
  } else {
    grade = "Every Loss is a Lesson! 💡";
    gradeColor = "text-red-400";
  }

  return {
    diversification: { points: divPts,          max: 25, feedback: divFeedback     },
    riskControl:     { points: rc.pts,           max: 25, feedback: rc.feedback     },
    outcome:         { points: outcomePts,       max: 25, feedback: outcomeFeedback },
    explanation:     { points: explanationPts,   max: 25, feedback: explanationFeedback },
    total,
    grade,
    gradeColor,
  };
}

// ─── Simulation ───────────────────────────────────────────────────────────────

export interface AssetReturnLine {
  asset:        string;
  weight:       number;
  returnPct:    number;
  contribution: number;
}

export interface SimulationResult {
  preset:             AllocationPreset;
  event:              MacroEventData;
  lines:              AssetReturnLine[];
  totalReturn:        number;
  benchmarkReturn:    number;
  riskScore:          number; // 0–100 — higher = riskier portfolio
  diversification:    number; // 0–100 — higher = better diversified
  lesson:             string;
}

// Core formula: portfolio return = Σ (weight × asset_return)
export function runSimulation(
  preset: AllocationPreset,
  event: MacroEventData
): SimulationResult {
  const alloc = ALLOCATION_PRESETS[preset];

  const assetKeys: { key: keyof PortfolioAllocation; label: string }[] = [
    { key: "stocks", label: "Stocks" },
    { key: "bonds",  label: "Bonds"  },
    { key: "cash",   label: "Cash"   },
    { key: "crypto", label: "Crypto" },
  ];

  const lines: AssetReturnLine[] = assetKeys.map(({ key, label }) => {
    const weight     = alloc[key] / 100;
    const returnPct  = event.returns[key];
    const contribution = weight * returnPct;
    return { asset: label, weight, returnPct, contribution };
  });

  const totalReturn = parseFloat(
    lines.reduce((sum, l) => sum + l.contribution, 0).toFixed(2)
  );

  // Risk score: weighted average of per-asset risk weights
  const riskScore = Math.round(
    assetKeys.reduce((sum, { key }) => sum + (alloc[key] / 100) * ASSET_RISK_WEIGHTS[key], 0)
  );

  // Diversification score: combines asset count and max-weight spread
  const nonZero = assetKeys.filter(({ key }) => alloc[key] > 0).length;
  const maxW    = Math.max(alloc.stocks, alloc.bonds, alloc.cash, alloc.crypto);
  const diversification = Math.round((nonZero / 4) * 40 + ((100 - maxW) / 100) * 60);

  return {
    preset,
    event,
    lines,
    totalReturn,
    benchmarkReturn: event.benchmarkReturn,
    riskScore,
    diversification,
    lesson: buildLesson(preset, event.name),
  };
}

function buildLesson(preset: AllocationPreset, event: MacroEventName): string {
  const lessons: Record<MacroEventName, Record<AllocationPreset, string>> = {
    "Inflation Storm": {
      Safe:        "Cash and bonds lose purchasing power in inflation — both of your heaviest holdings took a hit. Holding more stocks or real assets can shield you from rising prices.",
      Balanced:    "Your stock allocation softened the inflation blow on bonds and cash. Diversification doesn't eliminate risk — it manages it, and that's exactly what happened here.",
      Growth:      "Even stocks can struggle short-term during inflation uncertainty. A growth portfolio is no guarantee against this storm, though stocks are better than bonds here.",
      Speculative: "High crypto exposure crushed this portfolio in an inflation storm. Volatile assets rarely help during panic — they tend to amplify it.",
    },
    "Recession Storm": {
      Safe:        "Safe portfolios shine in recessions! Bonds gave positive returns and cash stayed stable. Defensive investing means being ready before the storm, not after it starts.",
      Balanced:    "Your bond allocation cushioned the stock losses during the recession — a textbook example of why diversification matters. Different assets moving differently is the whole point.",
      Growth:      "Growth portfolios take the hardest hits in recessions. Heavy stock exposure means heavy losses when markets contract. Knowing when to be defensive is a key skill.",
      Speculative: "The worst-case combo — stocks fell and crypto crashed sharply. Speculative assets tend to fall the furthest when fear takes over markets.",
    },
    "Bull Market Sunshine": {
      Safe:        "In a bull market, your safe portfolio was too cautious — you missed the big stock rally. That missed gain is called opportunity cost. Being too safe has a price too.",
      Balanced:    "A balanced portfolio captured solid stock growth while staying cushioned. Not the top performer, but a reliable, steady climber — often the smart long-term choice.",
      Growth:      "Growth portfolios love bull markets! High stock exposure meant riding the wave up. Just remember: bull markets don't last forever, so know when to rebalance.",
      Speculative: "High-risk paid off here in the bull run. Stocks and crypto both climbed. The key lesson: enjoy it, but stay alert — what goes up fast can fall just as fast.",
    },
    "Rate Hike Thunder": {
      Safe:        "Rate hikes are the Safe portfolio's hidden danger. Your big bond holding got crushed when rates rose — bonds and rates move in opposite directions.",
      Balanced:    "Bonds suffered hard from rate hikes even in a balanced portfolio. This is one of the trickiest environments because it hurts the defensive part of your portfolio.",
      Growth:      "Low bond exposure helped you avoid the worst rate-hike damage. When rates rise, lower bond weight is actually an advantage — the opposite of most strategies.",
      Speculative: "Rate hikes hit both bonds and crypto simultaneously. Two of your four asset classes got squeezed — understanding how rates affect each asset is a critical skill.",
    },
    "Crypto Fog": {
      Safe:        "Zero crypto exposure completely protected you from the crash. Sometimes knowing what NOT to own is just as valuable as knowing what to own.",
      Balanced:    "No crypto meant no crash damage. Your stocks and bonds held fine. This event reinforces that exposure to volatile assets isn't always rewarded.",
      Growth:      "No crypto in your growth portfolio meant you sailed through the fog. Concentrating in stocks rather than speculative assets was the smart call here.",
      Speculative: "20% crypto meant a big hit when crypto crashed. High-risk concentrated bets can backfire deeply. Spreading your speculative exposure across more assets could help.",
    },
  };

  return lessons[event]?.[preset] ?? "Every market event is a learning opportunity. Understanding how different assets behave in different conditions is the foundation of smart investing.";
}
