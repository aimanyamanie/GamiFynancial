/**
 * Phase 5 — Inflation Hydra mini-game data.
 *
 * Four rounds of household budgeting. Each round has a price multiplier
 * applied to base prices for food and rent. The player must cover the
 * minimum number of units of each essential to "survive" the round; any
 * leftover from the round's budget rolls into savings.
 */

export interface InflationRound {
  id: string;
  /** Price multiplier on BASE_PRICES for this round (1.0 = no inflation). */
  priceMultiplier: number;
  /** Budget the household has this round. */
  budget: number;
  /** Newspaper-style headline shown above the round. */
  headline: string;
}

export const BASE_PRICES = {
  food: 30,
  rent: 40,
} as const;

export const INFLATION_ROUNDS: InflationRound[] = [
  {
    id: "r1",
    priceMultiplier: 1.0,
    budget: 100,
    headline: "Quiet quarter. Prices steady.",
  },
  {
    id: "r2",
    priceMultiplier: 1.15,
    budget: 100,
    headline: "Groceries jump 15%. Rent ticks up.",
  },
  {
    id: "r3",
    priceMultiplier: 1.3,
    budget: 110,
    headline: "Inflation bites. Wages crawl.",
  },
  {
    id: "r4",
    priceMultiplier: 1.5,
    budget: 120,
    headline: "Heatwave on prices. Cover the basics.",
  },
];

/** Minimum units of each essential the household needs to survive a round. */
export const INFLATION_MIN_FOOD_UNITS = 1;
export const INFLATION_MIN_RENT_UNITS = 1;
