/**
 * Task #42 — Weekly Royal Briefing.
 *
 * A wall-clock, ISO-week-keyed news cadence that runs IN ADDITION TO the
 * existing turn-based news scroll. The first dashboard visit per ISO week
 * fires a "Royal Briefing" reveal (the existing NewsScrollReveal with a
 * "Weekly" eyebrow), seeds the active economic condition for the next
 * CONDITION_DURATION_CARDS swipes, and amplifies 1–2 buildings' passive
 * perks for the remainder of the week.
 *
 * Deterministic: same ISO week → same theme, on every device, every refresh.
 * Themes are advanced by a stable hash of the week key, with the previous
 * week's theme avoided so two consecutive weeks never repeat the same theme.
 */
import type { AgeBand } from "./avatars";
import type { EconomicConditionId } from "./economicConditions";
import type { BuildingId } from "./kingdomBuildings";

/** Multiplier applied to amplified buildings' passive-income perks for the week. */
export const WEEKLY_PERK_BOOST_FACTOR = 1.25;

export interface WeeklyTheme {
  id: string;
  /** Human title for the briefing eyebrow. */
  name: string;
  /** Maps to one of the 7 EconomicConditionIds for swipe-bias reuse. */
  conditionId: EconomicConditionId;
  /** Per-age-band headline. */
  headlinePerBand: Record<AgeBand, string>;
  /** 1–2 buildings whose passive coinPerTurn perks get amplified this week. */
  amplifiedBuildingIds: readonly BuildingId[];
  /** Short label for the dashboard amplifier chip. */
  amplifierLabel: string;
}

export const WEEKLY_THEMES: readonly WeeklyTheme[] = [
  {
    id: "boom-festival-week",
    name: "Festival Week",
    conditionId: "boom",
    headlinePerBand: {
      "10-13": "Festival Week Lifts Every Stall in the Square",
      "14-17": "Festival Week Drives Best Foot Traffic of the Season",
      "18-20": "Festival Week Lifts Discretionary Spending Across the Kingdom",
    },
    amplifiedBuildingIds: ["marketStall", "workshop"],
    amplifierLabel: "Market Stall & Workshop coin drips +25% this week",
  },
  {
    id: "boom-hiring-wave",
    name: "Hiring Wave",
    conditionId: "boom",
    headlinePerBand: {
      "10-13": "Shops Hiring Helpers for Saturday Rushes",
      "14-17": "Summer Hiring Surges Across the Marketplace",
      "18-20": "Payrolls Beat Forecast; Wage Growth Reaccelerates",
    },
    amplifiedBuildingIds: ["marketStall"],
    amplifierLabel: "Market Stall coin drip +25% this week",
  },
  {
    id: "boom-earnings-beats",
    name: "Earnings Beats",
    conditionId: "boom",
    headlinePerBand: {
      "10-13": "Bake Sale Earnings Top Last Year's Numbers",
      "14-17": "Vendor Earnings Beat Forecast Across the Quarter",
      "18-20": "Equity Earnings Beat Estimates; Guidance Lifted",
    },
    amplifiedBuildingIds: ["workshop"],
    amplifierLabel: "Workshop coin drip +25% this week",
  },
  {
    id: "recession-belt-tightening",
    name: "Belt-Tightening Week",
    conditionId: "recession",
    headlinePerBand: {
      "10-13": "Households Skip Extras; Coin Jars Quieter",
      "14-17": "Households Pull Back on Non-Essentials Kingdom-Wide",
      "18-20": "Consumer Discretionary Weakens; Staples Hold Up",
    },
    amplifiedBuildingIds: ["bank", "temple"],
    amplifierLabel: "Bank & Temple steady drips +25% this week",
  },
  {
    id: "recession-layoff-wave",
    name: "Layoff Wave",
    conditionId: "recession",
    headlinePerBand: {
      "10-13": "Some Shops Reduce Saturday Helpers",
      "14-17": "Hiring Freezes Spread Through the Marketplace",
      "18-20": "Layoff Announcements Tick Higher Sector-Wide",
    },
    amplifiedBuildingIds: ["bank"],
    amplifierLabel: "Bank coin drip +25% this week",
  },
  {
    id: "recession-austerity",
    name: "Austerity Quarter",
    conditionId: "recession",
    headlinePerBand: {
      "10-13": "Town Treasurer Asks Everyone to Save a Bit",
      "14-17": "Households Trim Subscriptions and Eating-Out Costs",
      "18-20": "Household Savings Rate Ticks Higher on Caution",
    },
    amplifiedBuildingIds: ["temple"],
    amplifierLabel: "Temple steady drip +25% this week",
  },
  {
    id: "rate-hike-tightening",
    name: "Central Bank Tightening",
    conditionId: "rate-hike",
    headlinePerBand: {
      "10-13": "The Bank Pays a Touch More on Savings This Week",
      "14-17": "Banks Lift Deposit Rates; Borrowers Renegotiate",
      "18-20": "Policy Rate Lifted 25 bps; Curve Repositions",
    },
    amplifiedBuildingIds: ["bank"],
    amplifierLabel: "Bank coin drip +25% this week",
  },
  {
    id: "rate-hike-mortgage-cycle",
    name: "Mortgage Cycle Resets",
    conditionId: "rate-hike",
    headlinePerBand: {
      "10-13": "Layaway Plans Cost a Touch More This Month",
      "14-17": "Borrowers Refinance as Rates Reset Higher",
      "18-20": "Mortgage Resets Squeeze Household Cash Flow",
    },
    amplifiedBuildingIds: ["bank", "castleWing"],
    amplifierLabel: "Bank & Castle Wing perks +25% this week",
  },
  {
    id: "inflation-grocery-prices",
    name: "Grocery Prices Climb",
    conditionId: "inflation",
    headlinePerBand: {
      "10-13": "Same Coins Buy Slightly Smaller Snack Bags",
      "14-17": "Café Menus Reprinted; Lattes Cost Half a Coin More",
      "18-20": "CPI (Consumer Price Index) Print Above Consensus on Food",
    },
    amplifiedBuildingIds: ["marketStall", "harbor"],
    amplifierLabel: "Market Stall & Harbor drips +25% this week",
  },
  {
    id: "inflation-fuel-surge",
    name: "Fuel Surge",
    conditionId: "inflation",
    headlinePerBand: {
      "10-13": "Wagon Rides Cost a Coin or Two More This Week",
      "14-17": "Delivery Fees Climb as Fuel Costs Pass Through",
      "18-20": "Energy Component Drives Bulk of Inflation Print",
    },
    amplifiedBuildingIds: ["harbor"],
    amplifierLabel: "Harbor coin drip +25% this week",
  },
  {
    id: "inflation-shrinkflation",
    name: "Shrinkflation Notes",
    conditionId: "inflation",
    headlinePerBand: {
      "10-13": "Snack Bags Look the Same — Slightly Less Inside",
      "14-17": "Pack Sizes Quietly Trimmed Across Staples Aisles",
      "18-20": "Shrinkflation Trend Documented in Staples Sector",
    },
    amplifiedBuildingIds: ["marketStall"],
    amplifierLabel: "Market Stall coin drip +25% this week",
  },
  {
    id: "tech-surge-ai-tools",
    name: "Smart Tools Adoption",
    conditionId: "tech-surge",
    headlinePerBand: {
      "10-13": "Workshops Test a Clever New Counting Helper",
      "14-17": "Side-Hustlers Adopt Smart Tools to Speed Up Orders",
      "18-20": "AI Adoption Lifts Productivity Estimates Sector-Wide",
    },
    amplifiedBuildingIds: ["workshop", "school"],
    amplifierLabel: "Workshop & School perks +25% this week",
  },
  {
    id: "tech-surge-automation",
    name: "Automation Wave",
    conditionId: "tech-surge",
    headlinePerBand: {
      "10-13": "New Tools Help Lemonade Stands Tally Faster",
      "14-17": "Print Shops Cut Job Times in Half with New Software",
      "18-20": "Software Margins Expand on Automation Productivity Gains",
    },
    amplifiedBuildingIds: ["workshop"],
    amplifierLabel: "Workshop coin drip +25% this week",
  },
  {
    id: "trade-shock-port-strike",
    name: "Port Strike",
    conditionId: "trade-shock",
    headlinePerBand: {
      "10-13": "Toy Boats Late by a Full Moon, Says Shop",
      "14-17": "Port Delays Ripple Through the Marketplace",
      "18-20": "Container Throughput Disrupted; Inventories Stretched",
    },
    amplifiedBuildingIds: ["harbor", "watchtower"],
    amplifierLabel: "Harbor & Watchtower perks +25% this week",
  },
  {
    id: "trade-shock-supply-chain",
    name: "Supply Chain Stress",
    conditionId: "trade-shock",
    headlinePerBand: {
      "10-13": "Bakers Substitute Flour as Shipments Stall",
      "14-17": "Vendors Diversify Suppliers After Two Late Shipments",
      "18-20": "Supply Chain Stress Index Jumps; Margins Squeezed",
    },
    amplifiedBuildingIds: ["harbor"],
    amplifierLabel: "Harbor coin drip +25% this week",
  },
  {
    id: "quiet-quarter-reset",
    name: "Quiet Reset Week",
    conditionId: "quiet-quarter",
    headlinePerBand: {
      "10-13": "Town Square Tidies Up After a Calm Week",
      "14-17": "Vendors Use the Lull to Rebuild Inventory",
      "18-20": "Macro Data Lands In-Line; Curve Largely Unchanged",
    },
    amplifiedBuildingIds: ["castleWing", "school"],
    amplifierLabel: "Castle Wing & School perks +25% this week",
  },
];

/**
 * ISO-week key in `YYYY-Www` form, computed in UTC so all devices in all
 * timezones agree on the week boundary. Follows ISO 8601: weeks start
 * Monday; week 1 of a year is the week containing the year's first
 * Thursday.
 */
export function getIsoWeekKey(date: Date = new Date()): string {
  // Anchor to UTC midnight so DST/timezones don't shift the week.
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  // ISO weeks treat Monday as day 1; getUTCDay() is 0=Sun..6=Sat.
  const dayNum = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  // Shift to the Thursday of the same ISO week (anchor for ISO year).
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/** Stable, dependency-free string hash used to deterministically pick a theme per week. */
function hashWeekKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Returns the ISO-week key for the calendar week immediately preceding the
 * given one. Pure calendar arithmetic — does NOT consult player state — so
 * every player on Earth resolves the same "previous week" for any given
 * `isoWeek`. Anchored to Monday so subtracting 3 days lands inside the
 * prior ISO week regardless of year/week boundaries.
 */
export function getPriorIsoWeek(isoWeek: string): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(isoWeek);
  if (!match) return isoWeek;
  const year = Number(match[1]);
  const week = Number(match[2]);
  // ISO week 1 contains Jan 4 — find that week's Monday, then add weeks.
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() === 0 ? 7 : jan4.getUTCDay();
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));
  const monday = new Date(week1Monday);
  monday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);
  monday.setUTCDate(monday.getUTCDate() - 3); // step into prior ISO week
  return getIsoWeekKey(monday);
}

/**
 * Deterministically pick the weekly theme for a given ISO week. Globally
 * deterministic: every player in the same calendar week resolves to the
 * same theme. Collision-avoidance compares against the PRIOR CALENDAR
 * week (W-1) — never player state — so two consecutive weeks never surface
 * the same theme for anyone.
 */
export function getThemeForIsoWeek(isoWeek: string): WeeklyTheme {
  const pool = WEEKLY_THEMES;
  const idx = hashWeekKey(isoWeek) % pool.length;
  const priorWeek = getPriorIsoWeek(isoWeek);
  if (priorWeek !== isoWeek) {
    const prevIdx = hashWeekKey(priorWeek) % pool.length;
    if (prevIdx === idx) {
      return pool[(idx + 1) % pool.length];
    }
  }
  return pool[idx];
}

const themeMap = new Map(WEEKLY_THEMES.map((t) => [t.id, t]));
export function getWeeklyTheme(id: string): WeeklyTheme | undefined {
  return themeMap.get(id);
}

/** Human-readable "Mar 18 2026" anchor for the start of the ISO week. */
export function formatIsoWeekLabel(isoWeek: string): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(isoWeek);
  if (!match) return isoWeek;
  const year = Number(match[1]);
  const week = Number(match[2]);
  // ISO week 1 contains Jan 4. Find the Monday of that week, then add
  // (week-1) * 7 days.
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() === 0 ? 7 : jan4.getUTCDay();
  const week1Mon = new Date(jan4);
  week1Mon.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));
  const target = new Date(week1Mon);
  target.setUTCDate(week1Mon.getUTCDate() + (week - 1) * 7);
  return target.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
