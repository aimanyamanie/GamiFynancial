/**
 * Phase 4 — Economic News Scroll.
 *
 * The Newspaper Editor (a cameo NPC byline) periodically reveals an
 * "economic condition" that biases the next 2–3 swipe outcomes. The
 * modifier is intentionally small (additive ±2 on a single stat) so the
 * narrative remains the primary teacher and the condition is felt rather
 * than measured.
 *
 * 7 conditions × ~10 headlines × 3 age bands. Each headline reads in the
 * editor's terse, deadline-pressed voice and never uses tier language.
 */
import type { AgeBand } from "./avatars";
import type { StatKey } from "./kingdomStats";

export type EconomicConditionId =
  | "boom"
  | "recession"
  | "rate-hike"
  | "inflation"
  | "tech-surge"
  | "trade-shock"
  | "quiet-quarter";

export interface ConditionStatModifier {
  stat: StatKey;
  /** Small additive nudge applied to the matching stat on the next 2–3 cards. */
  delta: number;
}

export interface EconomicCondition {
  id: EconomicConditionId;
  name: string;
  emoji: string;
  /** One-line summary surfaced under the headline. */
  summary: string;
  /** Stat biases for the cards that follow. */
  modifiers: readonly ConditionStatModifier[];
}

export const ECONOMIC_CONDITIONS: readonly EconomicCondition[] = [
  {
    id: "boom",
    name: "Boom",
    emoji: "📈",
    summary: "Hiring up. Spending up. Mood up.",
    modifiers: [
      { stat: "opportunity", delta: 2 },
      { stat: "mood", delta: 1 },
    ],
  },
  {
    id: "recession",
    name: "Recession",
    emoji: "📉",
    summary: "Cash gets tight. Caution pays.",
    modifiers: [
      { stat: "cash", delta: -2 },
      { stat: "mood", delta: -1 },
    ],
  },
  {
    id: "rate-hike",
    name: "Rate Hike",
    emoji: "🏦",
    summary: "Borrowing costs more. Saving pays a touch more.",
    modifiers: [
      { stat: "debt", delta: 2 },
      { stat: "savings", delta: 1 },
    ],
  },
  {
    id: "inflation",
    name: "Inflation",
    emoji: "🌡️",
    summary: "Prices drift up. Same money, smaller basket.",
    modifiers: [
      { stat: "cash", delta: -1 },
      { stat: "risk", delta: 1 },
    ],
  },
  {
    id: "tech-surge",
    name: "Tech Surge",
    emoji: "🚀",
    summary: "New tools open new lanes — for those who use them.",
    modifiers: [
      { stat: "investment", delta: 2 },
      { stat: "opportunity", delta: 1 },
    ],
  },
  {
    id: "trade-shock",
    name: "Trade Shock",
    emoji: "⚓",
    summary: "Supply chains hiccup. Some shelves go quiet.",
    modifiers: [
      { stat: "business", delta: -2 },
      { stat: "risk", delta: 1 },
    ],
  },
  {
    id: "quiet-quarter",
    name: "Quiet Quarter",
    emoji: "🌾",
    summary: "Not much moving. A good time to tidy the books.",
    modifiers: [
      { stat: "savings", delta: 1 },
      { stat: "risk", delta: -1 },
    ],
  },
] as const;

export const NEWSPAPER_EDITOR_BYLINE = "By the Newspaper Editor, Royal Gazette";

/** ~10 headlines per condition × 3 age bands. */
export const HEADLINES: Record<EconomicConditionId, Record<AgeBand, readonly string[]>> = {
  boom: {
    "10-13": [
      "Lemonade Stand Sales Hit Record High",
      "More Allowances Reported in Town Square",
      "Toy Shops Add Extra Shifts for Festival",
      "Bake Sale Earnings Double in a Single Weekend",
      "Kids' Markets Run Out of Stock by Noon",
      "Town Crier: 'Best Saturday Sales in Memory'",
      "Coin Jars Heavier as Chores Pay Up",
      "New Stalls Pop Up Along the Square",
      "Festival Tip Jars Overflow This Week",
      "Library Reports More Donations Than Last Year",
    ],
    "14-17": [
      "Summer Hiring Surges Across the Kingdom",
      "Side Hustles Multiply as Demand Climbs",
      "Vendors Report Best Quarter in Years",
      "Tutoring Bookings Up 40% on Last Year",
      "Marketplace Rents Climb on Strong Foot Traffic",
      "Apprenticeships Pay More to Hold On to Talent",
      "Weekend Gig Apps See Record Sign-Ups",
      "Print Shops Add Night Shift to Meet Orders",
      "Local Bands Booked Solid Through Summer",
      "Cafés Trial Higher Wages to Keep Staff",
    ],
    "18-20": [
      "GDP Growth Outpaces Forecasts; Wages Tick Up",
      "Equity Markets Print Fresh Highs on Earnings Beat",
      "Capital Expenditure Plans Expand Across Sectors",
      "Unemployment Rate Drops to a Multi-Year Low",
      "Small-Business Lending Activity Hits Record",
      "Consumer Confidence Index Climbs Three Months Running",
      "Manufacturing PMI Expands; New Orders Surge",
      "Retail Sales Beat Forecast; Discretionary Leads",
      "Treasury Receipts Up on Stronger Payrolls",
      "IPO Window Reopens as Risk Appetite Returns",
    ],
  },
  recession: {
    "10-13": [
      "Allowances Reportedly Smaller This Month",
      "Town Says: Maybe Skip the New Toy Today",
      "Snack Shops Trim Their Hours",
      "Bake Sales See Slower Saturday Crowds",
      "Lemonade Stands Cut Prices to Move Stock",
      "Coin Jars a Little Lighter This Week",
      "Toy Shop Postpones Its New Window Display",
      "Town Square Quieter Than Usual at Sundown",
      "Library Asks for Patience on New Books",
      "Festival Stalls Share Booths to Save Costs",
    ],
    "14-17": [
      "Hiring Freezes Spread Through the Marketplace",
      "Households Pull Back on Non-Essentials",
      "Vendors Brace for a Slower Festival",
      "Side-Hustle Tips Reportedly Down This Quarter",
      "Cafés Cut Hours as Foot Traffic Dwindles",
      "Tutoring Bookings Soften Through the Term",
      "Apprentice Hours Trimmed at Several Workshops",
      "Marketplace Rents Renegotiated Lower",
      "Music Venues Postpone New Bookings",
      "Print Shop Lays Off Seasonal Helpers",
    ],
    "18-20": [
      "Yield Curve Inversion Persists; GDP Print Soft",
      "Layoff Announcements Tick Higher Sector-Wide",
      "Consumer Confidence Slides on Outlook Cuts",
      "Industrial Production Contracts Two Months Running",
      "Credit Card Delinquency Rate Inches Higher",
      "Retail Sales Miss; Discretionary Categories Drag",
      "Small-Business Optimism Index Falls Sharply",
      "Earnings Guidance Cut Across Cyclicals",
      "Job Openings Fall Below Pre-Pandemic Trend",
      "Bond Yields Drop as Recession Risk Repriced",
    ],
  },
  "rate-hike": {
    "10-13": [
      "The Bank Pays a Tiny Bit More on Savings",
      "Borrowing Coins Costs More This Month",
      "Town Treasurer Says: Save, Don't Spend",
      "Piggy Banks Quietly Earn a Few Extra Pennies",
      "IOUs Between Friends Now Carry a Reminder Note",
      "Town Crier: 'Borrow Carefully This Quarter'",
      "Saving Jars Get a Small Sticker Bonus",
      "Toy Shop Layaway Plans Get a Touch Pricier",
      "Library Adds Posters About Saving Up First",
      "Bank Window Lines Form for the New Savings Rate",
    ],
    "14-17": [
      "Banks Lift Rates; Loan Repayments Climb",
      "Savings Accounts Quietly Pay More",
      "Borrowers Renegotiate as Costs Rise",
      "Phone Plans Stretch Out Payment Schedules",
      "Tutoring Loans Repriced; New Borrowers Hesitate",
      "Cafés Delay Equipment Upgrades on Credit",
      "Apprentice Tool Loans See Higher Carry Costs",
      "Marketplace Vendors Pay Down Lines of Credit",
      "Side-Hustle Coaches Recommend Cash Buffers",
      "Bank Notices: Higher Yield on Six-Month Term",
    ],
    "18-20": [
      "Central Bank Lifts Policy Rate 25 bps",
      "Mortgage Resets Hit Household Budgets",
      "Money Market Yields Inch Above Inflation",
      "Auto Loan Originations Slow on Higher Carrying Cost",
      "Corporate Refinancing Pipeline Trims Issuance",
      "Bank Net Interest Margins Expand This Quarter",
      "Housing Starts Cool as Mortgage Apps Decline",
      "Credit Card APR (Annual Percentage Rate) Resets Higher Across Issuers",
      "Treasury Bill Demand Surges on Attractive Yields",
      "Small-Business Loan Approvals Tighten Modestly",
    ],
  },
  inflation: {
    "10-13": [
      "Same Coins, Smaller Snack Bags",
      "Bakery Prices Up — Loaves a Bit Smaller Too",
      "Festival Ticket Costs a Little More This Year",
      "Lemonade Cup Sizes Quietly Shrink",
      "Toy Store Stickers Updated Twice This Month",
      "Bus Fare Bumped a Coin or Two Higher",
      "Town Square Snack Cart Trims Portions",
      "School Cafeteria Lists New, Higher Prices",
      "Birthday Party Supplies Cost a Bit More",
      "Library Café Adds a Tiny Surcharge",
    ],
    "14-17": [
      "Prices Creep Up Across the Marketplace",
      "Wages Lag the Climb in Living Costs",
      "Households Trade Down to Store Brands",
      "Café Menus Reprinted; Lattes Up Half a Coin",
      "Phone Plans Hike Monthly Fees Across Tiers",
      "Stationery Stores Pass Through Paper Costs",
      "Streaming Services Bump Subscription Prices",
      "Apprentice Lunches Cost More at Bench Cafés",
      "Marketplace Vendors Quietly Shrink Pack Sizes",
      "Tutors Adjust Hourly Fees to Match Costs",
    ],
    "18-20": [
      "CPI (Consumer Price Index) Print Comes In Above Consensus",
      "Real Wages Erode as Headline Inflation Holds",
      "Pricing Power Concentrated in Staples Sector",
      "Core Services Inflation Stays Sticky",
      "Producer Prices Rise on Energy Pass-Through",
      "Rent Component Drives Bulk of Monthly Print",
      "Inflation Expectations Drift Higher in Survey",
      "FX Weakness Adds to Imported Goods Pressure",
      "Wage-Price Spiral Risk Flagged in Bank Report",
      "Shrinkflation Trend Documented in Staples Aisles",
    ],
  },
  "tech-surge": {
    "10-13": [
      "New Tools Help Lemonade Stands Run Themselves",
      "Workshop Apprentices Try a Clever New Gadget",
      "Town Maps Updated by Tiny Magical Helpers",
      "Bake Sale Posters Designed by a Smart Quill",
      "Library Adds a 'Helpful Owl' Search Tool",
      "Toy Shop Tries a New Counting Machine",
      "Festival Stalls Use a Glowing Order Slate",
      "Town Crier Tests a Voice-Echo Trumpet",
      "Schoolyard Games Get a Speedy New Scorekeeper",
      "Coin Jars Pair With a Friendly Tally Helper",
    ],
    "14-17": [
      "New Tools Speed Up the Marketplace Overnight",
      "Side-Hustlers Adopt Smart Helpers in Droves",
      "Workshops Reorganize Around Faster Tools",
      "Tutoring Sessions Use New Practice Engines",
      "Cafés Trial Self-Service Order Pads",
      "Apprentices Share Tips on the New Workflow Tools",
      "Music Venues Test Smart Sound Mixers",
      "Print Shops Cut Job Times in Half with New Software",
      "Marketplace Vendors Test One-Tap Checkout",
      "Schools Pilot Smart Tutoring Add-Ons",
    ],
    "18-20": [
      "AI Adoption Lifts Productivity Estimates",
      "Capex Rotates Toward Compute and Tooling",
      "Tech Sector Revisions Drag Index Higher",
      "Cloud Spending Reaccelerates on AI Workloads",
      "Software Margins Expand on Automation Gains",
      "Semiconductor Equipment Orders Hit New Highs",
      "Enterprise Pilots Move to Production Faster",
      "Productivity Print Surprises to the Upside",
      "Talent Premiums Concentrate in AI Skill Sets",
      "Venture Funding Tilts Heavily Toward AI Tooling",
    ],
  },
  "trade-shock": {
    "10-13": [
      "Some Shop Shelves Are a Little Empty",
      "Imports Delayed at the Harbor This Week",
      "Bakers Substitute Flour as Shipments Stall",
      "Toy Boats Late by a Full Moon, Says Shop",
      "Festival Costumes Held Up at the Border",
      "Lemonade Stand Swaps to Local Lemons",
      "Workshop Asks Kids to Trade Spare Nails",
      "Library Reports Late Arrival of New Storybooks",
      "Town Crier: 'Patience, Wagons Are Slow This Week'",
      "Marketplace Sees Empty Spot Where Imports Sat",
    ],
    "14-17": [
      "Port Delays Ripple Through the Marketplace",
      "Vendors Scramble to Find New Suppliers",
      "Cross-Border Shipments Slow on New Rules",
      "Cafés Substitute Beans After Shipment Stalls",
      "Print Shops Switch Paper Brands Mid-Run",
      "Apprentice Tools Backordered for Two Weeks",
      "Phone Repair Stalls Wait on Imported Screens",
      "Side-Hustle Suppliers Diversify Their Routes",
      "Music Venues Delay New Gear Installations",
      "Marketplace Posts Notice on Slower Restocks",
    ],
    "18-20": [
      "Tariff Dispute Disrupts Container Throughput",
      "Supply Chain Stress Index Jumps; Margins Squeezed",
      "Procurement Teams Diversify Sourcing Plans",
      "Inventory-to-Sales Ratios Climb on Late Shipments",
      "Freight Rates Spike on Reroutes Around the Cape",
      "Manufacturers Cite Component Shortages in Guidance",
      "Auto OEMs Idle Lines Pending Chip Deliveries",
      "Retailers Pull Forward Holiday Orders by Weeks",
      "Customs Backlogs Lengthen at Major Hubs",
      "Companies Increase Safety Stock as Buffers",
    ],
  },
  "quiet-quarter": {
    "10-13": [
      "Not Much New on the Town Square Today",
      "Townsfolk Tidy Stalls; Few Headlines to Report",
      "Quiet Week — Editor Catches Up on the Crossword",
      "Toy Shop Reorganizes Its Back Room",
      "Lemonade Stands Stick With Last Week's Recipe",
      "Festival Plans Move Along Without Surprises",
      "Library Reshelves Books at a Calm Pace",
      "Bake Sale Returns to Its Usual Saturday Rhythm",
      "Coin Jars Slowly but Steadily Fill Up",
      "Town Crier: 'A Calm Report This Morning'",
    ],
    "14-17": [
      "Markets Drift Sideways on Light Volume",
      "Vendors Use the Lull to Rebuild Inventory",
      "Quiet Quarter Lets Households Recalibrate",
      "Cafés Test New Menu Ideas in Slow Hours",
      "Side-Hustlers Use Downtime to Update Portfolios",
      "Apprentices Train on New Skills This Week",
      "Tutors Refresh Lesson Plans Ahead of Term",
      "Print Shops Catch Up on Maintenance Backlog",
      "Marketplace Reviews Pricing Without Big Changes",
      "Music Venues Schedule Routine Sound Checks",
    ],
    "18-20": [
      "Volatility Compresses; Range-Bound Trading Dominates",
      "Earnings Season Lull; Guidance Reaffirmed",
      "Macro Data Lands In-Line; Curve Unchanged",
      "Issuance Calendar Light Across Investment Grade",
      "Sector Rotation Quiet; Beta Trades Subdued",
      "FX Pairs Hover Near Multi-Week Averages",
      "Commodities Steady on Balanced Inventory Reads",
      "Survey Data Mostly Unchanged Month-Over-Month",
      "Banks Use Lull to Refine Risk Models",
      "M&A Activity Slows Ahead of Year-End Reviews",
    ],
  },
};

const conditionMap = new Map(ECONOMIC_CONDITIONS.map((c) => [c.id, c]));

export function getCondition(id: EconomicConditionId): EconomicCondition | undefined {
  return conditionMap.get(id);
}

/** Pick a headline for a given condition + age band. Deterministic per index. */
export function pickHeadline(
  id: EconomicConditionId,
  ageBand: AgeBand,
  rng: () => number = Math.random,
): string {
  const pool = HEADLINES[id]?.[ageBand] ?? [];
  if (pool.length === 0) return ECONOMIC_CONDITIONS.find((c) => c.id === id)?.name ?? id;
  return pool[Math.floor(rng() * pool.length)] ?? pool[0];
}

/** Pick a fresh condition ID at random, optionally avoiding a recent one. */
export function pickCondition(
  avoidId: EconomicConditionId | null = null,
  rng: () => number = Math.random,
): EconomicCondition {
  const pool = avoidId
    ? ECONOMIC_CONDITIONS.filter((c) => c.id !== avoidId)
    : [...ECONOMIC_CONDITIONS];
  const idx = Math.floor(rng() * pool.length);
  return pool[idx] ?? pool[0];
}

/** How many cards a condition biases after it lands. */
export const CONDITION_DURATION_CARDS = 3;

/** How often a news scroll arrives, in turns (±1 turn jitter). */
export const NEWS_SCROLL_INTERVAL_TURNS = 7;
