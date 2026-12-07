/**
 * Phase 5 — Debt Dragon mini-game data.
 *
 * Four debts the player must order by payoff priority. The "right" order
 * is highest APR first (the avalanche method). Amounts are realistic
 * youth-adjacent figures so the magnitudes feel plausible without being
 * scary.
 */

export interface DebtItem {
  id: string;
  emoji: string;
  name: string;
  /** Outstanding balance in dollars. */
  amount: number;
  /** Annual percentage rate. Higher = more urgent. */
  apr: number;
  /** Plain-English why-this-rate hint shown in the post-game review. */
  why: string;
}

export const DEBT_ITEMS: DebtItem[] = [
  {
    id: "payday-loan",
    emoji: "🏪",
    name: "Payday loan",
    amount: 200,
    apr: 36,
    why: "Tiny balance, brutal APR. Burns the fastest.",
  },
  {
    id: "credit-card",
    emoji: "💳",
    name: "Credit card balance",
    amount: 800,
    apr: 24,
    why: "Big enough that even 'minimum payment' grows the balance.",
  },
  {
    id: "phone-bill",
    emoji: "📱",
    name: "Late phone bill",
    amount: 120,
    apr: 18,
    why: "Late fees compound monthly. Small but mean.",
  },
  {
    id: "student-loan",
    emoji: "🎓",
    name: "Student loan",
    amount: 4500,
    apr: 6,
    why: "Big balance, low rate. Pay the minimum, attack the others.",
  },
];

/** Returns the optimal payoff order (highest APR first). */
export function optimalDebtOrder(items: DebtItem[] = DEBT_ITEMS): string[] {
  return [...items].sort((a, b) => b.apr - a.apr).map((d) => d.id);
}
