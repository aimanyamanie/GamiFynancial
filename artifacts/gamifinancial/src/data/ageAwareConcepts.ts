/**
 * Age-Aware Content Layer
 * ============================================================================
 *
 * The app teaches financial concepts to three age bands. The same concept
 * (e.g. "Budgeting a Windfall") is taught with a different scenario, choices,
 * vocabulary, and reward weight depending on the player's age band:
 *
 *   - "10-13" → Explorer Mode: simple, concrete, low jargon, 3 choices typical.
 *   - "14-17" → Builder Mode: realistic teen decisions, 4 choices, terms like
 *     inflation, debt, emergency fund.
 *   - "18-20" → Analyst Mode: college / young-adult framing, 4 choices with
 *     nuanced distractors, terms like liquidity, opportunity cost, rebalancing.
 *
 * ─── How to add a new quest concept ─────────────────────────────────────────
 *   1. Add an entry to QUEST_CONCEPTS with a unique `id` (prefix `qc-`).
 *   2. Provide all three age variants in `ageVariants`. If only some are
 *      provided, the resolver will fall back to "14-17" (Builder) and warn.
 *   3. Pick a Bloom level appropriate to the band (Explorer ≤ Apply,
 *      Builder Understand-Analyze, Analyst Apply-Evaluate).
 *   4. Pick rewards in the spec range (Explorer 10-20 XP / 5-15 coins,
 *      Builder 20-35 / 10-25, Analyst 30-50 / 15-35).
 *
 * ─── How to add a new Main Story event concept ──────────────────────────────
 *   Same pattern, but in EVENT_CONCEPTS with `id` prefix `ec-` and a
 *   `turnType` so the engine knows which slot of the 5-turn cycle it fits.
 *
 * The resolver (./ageContent.ts) is the single read-time entry point — the
 * rest of the app continues to consume the existing Quest / KingdomEvent
 * shapes, so screens did not need to be rewritten.
 * ============================================================================
 */

import type { AgeBand } from "./avatars";
import type { QuestWorld, QuestOption } from "./quests";
import type { TurnType, EventCategory, EventChoice } from "./kingdomEvents";

export type BloomLevel =
  | "Remember"
  | "Understand"
  | "Apply"
  | "Analyze"
  | "Evaluate";

export type Difficulty = "Easy" | "Medium" | "Advanced";

// ─── Quest concept types ────────────────────────────────────────────────────

export interface QuestAgeVariant {
  ageBand: AgeBand;
  bloomLevel: BloomLevel;
  difficulty: Difficulty;
  title: string;
  scenario: string;
  options: QuestOption[];
  explanation: string;
  xpReward: number;
  coinReward: number;
}

export interface QuestConcept {
  id: string;
  world: QuestWorld;
  /** Short concept label shown to teachers / debug only. */
  baseConcept: string;
  /** Building unlocked the FIRST time this concept is completed (any age). */
  buildingUnlocked?: string;
  ageVariants: Partial<Record<AgeBand, QuestAgeVariant>>;
}

// ─── Main Story event concept types ─────────────────────────────────────────

export interface EventAgeVariant {
  ageBand: AgeBand;
  bloomLevel: BloomLevel;
  difficulty: Difficulty;
  title: string;
  story: string;
  choices: EventChoice[];
  educational: string;
  realLife: string;
  xpReward: number;
  coinReward: number;
}

export interface EventConcept {
  id: string;
  category: EventCategory;
  turnType: TurnType;
  baseConcept: string;
  icon: string;
  vibe: "storm" | "sun" | "warning" | "neutral";
  ageVariants: Partial<Record<AgeBand, EventAgeVariant>>;
}

// ─── Quest concepts (10 concepts × 3 age variants = 30 quests) ──────────────

export const QUEST_CONCEPTS: QuestConcept[] = [
  // ── 1. Budgeting a windfall ───────────────────────────────────────────────
  {
    id: "qc-windfall",
    world: "Budget Village",
    baseConcept: "Budgeting a windfall",
    buildingUnlocked: "Piggy Bank Cottage",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Apply",
        difficulty: "Easy",
        title: "Birthday Money Choice",
        scenario:
          "You received $50 for your birthday. You want a new toy, but you're also saving for a bike that costs $120.",
        options: [
          { id: "qc-windfall-10-13-opt-a", text: "Save some and spend some — split it in half", isCorrect: true, tone: "save" },
          { id: "qc-windfall-10-13-opt-b", text: "Spend all $50 on the toy today", isCorrect: false, tone: "spend" },
          { id: "qc-windfall-10-13-opt-c", text: "Give all the money away without asking an adult", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Saving some and spending some helps you enjoy today while still working toward your bigger goal.",
        xpReward: 15,
        coinReward: 10,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Part-Time Paycheck Plan",
        scenario:
          "You earned $150 from a weekend job. You want new sneakers, but you also need to save for school expenses.",
        options: [
          { id: "qc-windfall-14-17-opt-a", text: "Spend it all on the sneakers", isCorrect: false, tone: "spend" },
          { id: "qc-windfall-14-17-opt-b", text: "Save 50%, spend 30% on wants, keep 20% flexible", isCorrect: true, tone: "save" },
          { id: "qc-windfall-14-17-opt-c", text: "Put it all into a risky day-trading app", isCorrect: false, tone: "neutral" },
          { id: "qc-windfall-14-17-opt-d", text: "Ignore the money until it disappears from your account", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "A simple plan helps balance today's wants with future needs. Budgeting gives every dollar a job — that's how a paycheck stops vanishing.",
        xpReward: 25,
        coinReward: 18,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Internship Income Allocation",
        scenario:
          "You received a $1,000 internship paycheck. Rent is due soon, you have a small credit card balance, and you want to start investing.",
        options: [
          { id: "qc-windfall-18-20-opt-a", text: "Make only the minimum payment on your credit card and redirect the rest toward lifestyle upgrades", isCorrect: false, tone: "borrow" },
          { id: "qc-windfall-18-20-opt-b", text: "Invest the full $1,000 right away — expected market returns might outpace your debt interest rate", isCorrect: false, tone: "invest" },
          { id: "qc-windfall-18-20-opt-c", text: "Pay essentials, knock down high-interest debt, build cash reserve, then invest the rest", isCorrect: true, tone: "save" },
          { id: "qc-windfall-18-20-opt-d", text: "Leave all $1,000 sitting idle in your checking account until you eventually decide on a plan", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Good cash management prioritizes obligations, then high-interest debt, then liquidity, and only then long-term investing. Paying 20%+ credit card interest while investing in stocks is usually a losing trade — the guaranteed return from killing debt beats the expected return of the market.",
        xpReward: 40,
        coinReward: 28,
      },
    },
  },

  // ── 2. Needs vs Wants ────────────────────────────────────────────────────
  {
    id: "qc-needs-wants",
    world: "Budget Village",
    baseConcept: "Needs vs wants",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Lunch or Stickers?",
        scenario:
          "You only have enough money for one thing today: lunch at school OR a pack of cool stickers.",
        options: [
          { id: "qc-needs-wants-10-13-opt-a", text: "Buy the stickers — they look awesome", isCorrect: false, tone: "spend" },
          { id: "qc-needs-wants-10-13-opt-b", text: "Buy lunch — your body needs food", isCorrect: true, tone: "spend" },
          { id: "qc-needs-wants-10-13-opt-c", text: "Skip both and stay hungry", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Needs come first. Lunch keeps you healthy and able to learn. Stickers are fun, but they can wait.",
        xpReward: 12,
        coinReward: 8,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Phone Bill vs Concert Ticket",
        scenario:
          "Your phone bill ($45) is due Friday. A concert ticket ($60) for tonight just dropped. You only have $70.",
        options: [
          { id: "qc-needs-wants-14-17-opt-a", text: "Buy the concert ticket tonight and just accept the late fee on your phone bill this month", isCorrect: false, tone: "spend" },
          { id: "qc-needs-wants-14-17-opt-b", text: "Use a buy-now-pay-later app to cover both purchases and deal with the payments next month", isCorrect: false, tone: "spend" },
          { id: "qc-needs-wants-14-17-opt-c", text: "Pay the phone bill, then decide if $25 covers any concert option", isCorrect: true, tone: "neutral" },
          { id: "qc-needs-wants-14-17-opt-d", text: "Borrow $35 from a friend so you can do both tonight and pay them back whenever you can", isCorrect: false, tone: "borrow" },
        ],
        explanation:
          "Bills are obligations — missing them hurts your credit and racks up late fees. Pay needs first, then decide what wants you can actually afford.",
        xpReward: 25,
        coinReward: 18,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Fixed vs Discretionary in Your Budget",
        scenario:
          "Reviewing last month: rent $900, groceries $300, takeout $280, streaming subscriptions $65, transit $90. Income was $1,800. You want to start an emergency fund.",
        options: [
          { id: "qc-needs-wants-18-20-opt-a", text: "Wait until next month to revisit the budget and see whether your cash flow naturally improves first", isCorrect: false, tone: "neutral" },
          { id: "qc-needs-wants-18-20-opt-b", text: "Look for a cheaper apartment and move as soon as your lease allows to lower your biggest fixed cost", isCorrect: false, tone: "spend" },
          { id: "qc-needs-wants-18-20-opt-c", text: "Cancel your transit pass and walk to work in any weather to cut that monthly expense entirely", isCorrect: false, tone: "neutral" },
          { id: "qc-needs-wants-18-20-opt-d", text: "Cut takeout and unused subscriptions first — variable wants are the easiest lever", isCorrect: true, tone: "spend" },
        ],
        explanation:
          "When budgets are tight, attack discretionary spending (wants) before disrupting fixed costs. Cutting $200 of takeout and unused subscriptions frees cash flow without hurting your housing, food, or commute. Lifestyle creep is the silent enemy of an emergency fund.",
        xpReward: 35,
        coinReward: 22,
      },
    },
  },

  // ── 3. Emergency fund ────────────────────────────────────────────────────
  {
    id: "qc-emergency-fund",
    world: "Banking Bay",
    baseConcept: "Emergency fund",
    buildingUnlocked: "Safety Vault",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "The Broken Phone",
        scenario:
          "Your phone screen cracks. Repairs cost $40. You have $60 in birthday money. What should you do?",
        options: [
          { id: "qc-emergency-fund-10-13-opt-a", text: "Spend the $60 on snacks instead", isCorrect: false, tone: "spend" },
          { id: "qc-emergency-fund-10-13-opt-b", text: "Ignore it — phones still work cracked", isCorrect: false, tone: "neutral" },
          { id: "qc-emergency-fund-10-13-opt-c", text: "Use $40 of your savings to fix it", isCorrect: true, tone: "save" },
        ],
        explanation:
          "Saving money for surprises means you don't have to panic when something breaks. That's what an emergency fund is for.",
        xpReward: 15,
        coinReward: 10,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Three Months of Expenses",
        scenario:
          "You spend about $200 a month (gas, food, fun). How much should an emergency fund hold to cover surprises like a car repair or losing your part-time job?",
        options: [
          { id: "qc-emergency-fund-14-17-opt-a", text: "$50 — a small cushion like that is enough to cover most everyday surprises at your age", isCorrect: false, tone: "neutral" },
          { id: "qc-emergency-fund-14-17-opt-b", text: "$0 — you're young and emergencies are rare at your age, so there's no need to set money aside yet", isCorrect: false, tone: "neutral" },
          { id: "qc-emergency-fund-14-17-opt-c", text: "$10,000 — the bigger the emergency fund the better, so save as much as you possibly can", isCorrect: false, tone: "save" },
          { id: "qc-emergency-fund-14-17-opt-d", text: "Around $600 — about three months of your spending", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "A common rule is to keep about 3 months of expenses in cash for emergencies. It cushions a job loss, a surprise bill, or a car repair without needing credit cards.",
        xpReward: 28,
        coinReward: 20,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Where to Park Your Emergency Fund",
        scenario:
          "You've built a $4,500 emergency fund. Where should it live so it stays liquid AND earns something?",
        options: [
          { id: "qc-emergency-fund-18-20-opt-a", text: "A high-yield savings account or money-market fund — safe, liquid, beats checking", isCorrect: true, tone: "invest" },
          { id: "qc-emergency-fund-18-20-opt-b", text: "An S&P 500 index fund — equity returns are higher over time and you can always sell when you need cash", isCorrect: false, tone: "invest" },
          { id: "qc-emergency-fund-18-20-opt-c", text: "A 5-year CD at the highest available rate — locking in maximum yield is worth it for an emergency fund", isCorrect: false, tone: "save" },
          { id: "qc-emergency-fund-18-20-opt-d", text: "Crypto stablecoins deposited in a DeFi yield protocol to earn well above standard bank savings rates", isCorrect: false, tone: "save" },
        ],
        explanation:
          "An emergency fund's job is liquidity and capital preservation — NOT return. A high-yield savings account keeps it accessible same-day, FDIC-insured, and earns 4-5% in many environments. Stocks can drop 30% in the same month you need the cash; CDs lock you up; DeFi adds smart-contract risk.",
        xpReward: 38,
        coinReward: 26,
      },
    },
  },

  // ── 4. Debt choice ───────────────────────────────────────────────────────
  {
    id: "qc-debt-choice",
    world: "Banking Bay",
    baseConcept: "Debt choice",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Borrowing From a Friend",
        scenario:
          "Your friend asks to borrow $5 and promises to pay you back next week. You only have $5 left for the week.",
        options: [
          { id: "qc-debt-choice-10-13-opt-a", text: "Politely say you can't right now — you need it yourself", isCorrect: true, tone: "neutral" },
          { id: "qc-debt-choice-10-13-opt-b", text: "Lend them the $5 — a good friend always pays you back eventually so it'll be fine", isCorrect: false, tone: "neutral" },
          { id: "qc-debt-choice-10-13-opt-c", text: "Lend the $5 and ask for $2 extra back, since it's fair to charge a small fee for the favor of lending", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "It's okay to say no when lending would leave you stuck. Being kind doesn't mean putting yourself in trouble.",
        xpReward: 12,
        coinReward: 8,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Analyze",
        difficulty: "Medium",
        title: "Buy Now, Pay Later for Sneakers",
        scenario:
          "$140 sneakers are offered as 4 payments of $35 with a 'buy now, pay later' app. You only have $40 right now.",
        options: [
          { id: "qc-debt-choice-14-17-opt-a", text: "Wait, save $25/week for 4 weeks, then buy them outright", isCorrect: true, tone: "save" },
          { id: "qc-debt-choice-14-17-opt-b", text: "Take the BNPL deal — it's the same price, just split up", isCorrect: false, tone: "neutral" },
          { id: "qc-debt-choice-14-17-opt-c", text: "Use a credit card and pay the minimum for a year", isCorrect: false, tone: "borrow" },
          { id: "qc-debt-choice-14-17-opt-d", text: "Take three different BNPL deals at once for shoes, hoodie, and a hat", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "BNPL feels free but it trains you to spend money you don't have. Late fees and stacked payments quietly add up. Saving up first means you actually own what you buy.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Student Loan vs Personal Loan",
        scenario:
          "You need $8,000 for a coding bootcamp. Options: a federal student-style loan at 6% APR (Annual Percentage Rate), or a personal loan at 14% APR.",
        options: [
          { id: "qc-debt-choice-18-20-opt-a", text: "Personal loan at 14% APR — the quicker approval timeline makes the higher rate worth paying", isCorrect: false, tone: "neutral" },
          { id: "qc-debt-choice-18-20-opt-b", text: "Federal-style loan at 6% — lower rate and often more flexible repayment", isCorrect: true, tone: "neutral" },
          { id: "qc-debt-choice-18-20-opt-c", text: "Credit card cash advance — it's the fastest and most convenient funding option you can access today", isCorrect: false, tone: "borrow" },
          { id: "qc-debt-choice-18-20-opt-d", text: "Skip the bootcamp entirely and rely on free online tutorials to build all the skills at your own pace", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Interest rate is the cost of borrowing, and it compounds. The 8-percentage-point spread on $8,000 over 5 years is roughly $2,000 in extra interest. Cheaper debt with flexible repayment terms almost always beats faster, more expensive debt — even though both feel like 'just a loan.'",
        xpReward: 42,
        coinReward: 30,
      },
    },
  },

  // ── 5. Saving vs Investing ────────────────────────────────────────────────
  {
    id: "qc-save-vs-invest",
    world: "Investment Island",
    baseConcept: "Saving vs investing",
    buildingUnlocked: "Growth Greenhouse",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Mattress or Bank?",
        scenario:
          "You want to keep $100 safe for a year. Where should you put it?",
        options: [
          { id: "qc-save-vs-invest-10-13-opt-a", text: "Put it in a savings account at a bank", isCorrect: true, tone: "save" },
          { id: "qc-save-vs-invest-10-13-opt-b", text: "Hide it under your mattress where you know it's safe and can reach it anytime", isCorrect: false, tone: "neutral" },
          { id: "qc-save-vs-invest-10-13-opt-c", text: "Bury it in the backyard so no one else can find it and it stays yours", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "A bank keeps your money safe AND adds a little extra each year (interest). A mattress doesn't grow your money.",
        xpReward: 15,
        coinReward: 10,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "$500 for College in 4 Years",
        scenario:
          "You have $500 you want to use for college expenses in about 4 years. Where should it go?",
        options: [
          { id: "qc-save-vs-invest-14-17-opt-a", text: "All in a savings account where it's totally safe and you can't lose any of the principal amount", isCorrect: false, tone: "save" },
          { id: "qc-save-vs-invest-14-17-opt-b", text: "Mostly invested in a diversified index fund — 4 years gives time to ride dips", isCorrect: true, tone: "invest" },
          { id: "qc-save-vs-invest-14-17-opt-c", text: "All in a single trending stock you heard about on social media to maximize your potential gains", isCorrect: false, tone: "invest" },
          { id: "qc-save-vs-invest-14-17-opt-d", text: "All in a popular crypto meme coin that could multiply many times over in just a few months", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Money you won't need for several years can usually grow more in diversified investments than in pure savings. But concentrating in one stock or meme coin is gambling — diversification is what makes investing different from betting.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Down Payment in 18 Months vs Retirement",
        scenario:
          "You're saving for two goals: a $10K car down payment in 18 months, and retirement decades away. Where should each pot live?",
        options: [
          { id: "qc-save-vs-invest-18-20-opt-a", text: "Keep both pots in a savings account so the balances remain stable and neither one can ever drop", isCorrect: false, tone: "save" },
          { id: "qc-save-vs-invest-18-20-opt-b", text: "Put both pots into diversified stock index funds to maximize long-run expected returns on both goals", isCorrect: false, tone: "invest" },
          { id: "qc-save-vs-invest-18-20-opt-c", text: "Down payment in HYSA (High-Yield Savings Account) / short-term bonds; retirement in diversified equity index funds", isCorrect: true, tone: "invest" },
          { id: "qc-save-vs-invest-18-20-opt-d", text: "Split both pots across two different cryptocurrencies as a contemporary approach to diversification", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Time horizon drives the asset choice. Money needed in under ~3 years should not sit in volatile assets — a 30% stock-market drawdown right before you buy the car would wreck the plan. Long-horizon money (retirement) can absorb volatility and benefit from equity returns and compounding.",
        xpReward: 40,
        coinReward: 28,
      },
    },
  },

  // ── 6. Diversification ───────────────────────────────────────────────────
  {
    id: "qc-diversification",
    world: "Investment Island",
    baseConcept: "Diversification",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Don't Put All Your Eggs in One Basket",
        scenario:
          "You have 10 eggs. You can carry them all in one basket, or split them across three baskets. Which is safer for the eggs?",
        options: [
          { id: "qc-diversification-10-13-opt-a", text: "Carry all ten eggs together in one basket since it's simpler and easier to manage that way", isCorrect: false, tone: "neutral" },
          { id: "qc-diversification-10-13-opt-b", text: "Split across three baskets — if one drops, you don't lose everything", isCorrect: true, tone: "neutral" },
          { id: "qc-diversification-10-13-opt-c", text: "Carry one egg at a time in your hands, making ten separate trips until they're all moved over", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Spreading things out keeps you safer. With money, this is called diversification — owning a little of many things, not all of one thing.",
        xpReward: 12,
        coinReward: 8,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "$200 Across Companies",
        scenario:
          "You have $200 to invest. Which approach spreads risk the best?",
        options: [
          { id: "qc-diversification-14-17-opt-a", text: "Buy $200 worth of a single trending stock that you've been watching closely for the past few weeks", isCorrect: false, tone: "invest" },
          { id: "qc-diversification-14-17-opt-b", text: "Split it across the two stocks your friends have been recommending since they seem well-informed", isCorrect: false, tone: "invest" },
          { id: "qc-diversification-14-17-opt-c", text: "Buy a fund that holds hundreds of companies (an index fund)", isCorrect: true, tone: "invest" },
          { id: "qc-diversification-14-17-opt-d", text: "Put all $200 into a single crypto coin that has been performing well and gaining popularity recently", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "An index fund instantly spreads your $200 across many companies. If one fails, the others can balance it out. That's diversification — and it's how most beginners reduce risk without giving up growth.",
        xpReward: 28,
        coinReward: 20,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "True vs False Diversification",
        scenario:
          "Your portfolio: 25% Apple, 25% Microsoft, 25% Google, 25% Amazon. Are you diversified?",
        options: [
          { id: "qc-diversification-18-20-opt-a", text: "No — it's actually smarter to concentrate your money into a single stock that you genuinely understand", isCorrect: false, tone: "invest" },
          { id: "qc-diversification-18-20-opt-b", text: "Yes — owning four separate companies as individual positions is by definition a diversified portfolio", isCorrect: false, tone: "invest" },
          { id: "qc-diversification-18-20-opt-c", text: "Yes — they're all included in the S&P 500, which by definition makes you diversified across the index", isCorrect: false, tone: "neutral" },
          { id: "qc-diversification-18-20-opt-d", text: "No — all four are large-cap US tech, highly correlated. Add other sectors, geographies, and asset classes", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "Diversification is about uncorrelated risk, not just count. Four mega-cap tech names move together when rates rise or tech sells off — they don't reduce sector or factor risk. Real diversification mixes asset classes (stocks/bonds), geographies (US/international), and sectors.",
        xpReward: 42,
        coinReward: 30,
      },
    },
  },

  // ── 7. Inflation (quest) ─────────────────────────────────────────────────
  {
    id: "qc-inflation",
    world: "Budget Village",
    baseConcept: "Inflation",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Remember",
        difficulty: "Easy",
        title: "Why Snacks Cost More",
        scenario:
          "Last year a candy bar cost $1. This year the same candy bar costs $1.25. What's happening?",
        options: [
          { id: "qc-inflation-10-13-opt-a", text: "The store owner is being unfair and choosing to overcharge you for no good reason", isCorrect: false, tone: "neutral" },
          { id: "qc-inflation-10-13-opt-b", text: "Candy bars are getting bigger and better, so it makes sense that they cost a little more now", isCorrect: false, tone: "neutral" },
          { id: "qc-inflation-10-13-opt-c", text: "Prices go up over time — that's called inflation", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "When prices slowly rise over time, that's inflation. Your $1 today buys less than your $1 last year.",
        xpReward: 15,
        coinReward: 10,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Cash Under the Mattress",
        scenario:
          "You hide $1,000 under your mattress for 5 years. Inflation averages 3% per year. What happens to your money's real buying power?",
        options: [
          { id: "qc-inflation-14-17-opt-a", text: "Stays exactly the same — it's still $1,000 in cash, so your buying power hasn't changed at all", isCorrect: false, tone: "neutral" },
          { id: "qc-inflation-14-17-opt-b", text: "Falls all the way to zero, because inflation completely wipes out the value of cash over just a few years", isCorrect: false, tone: "neutral" },
          { id: "qc-inflation-14-17-opt-c", text: "Grows and actually doubles, because any money you hold on to naturally gains value over a five-year period", isCorrect: false, tone: "neutral" },
          { id: "qc-inflation-14-17-opt-d", text: "Loses about 14% of buying power — same dollars buy noticeably less", isCorrect: true, tone: "spend" },
        ],
        explanation:
          "Inflation quietly erodes the value of cash. After 5 years at 3% annual inflation, your $1,000 buys what about $863 buys today. Even a basic savings account that earns interest helps you keep up.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Real vs Nominal Returns",
        scenario:
          "Your savings account pays 4.5% interest. Inflation is running at 3.2%. What's your REAL return — and what does that mean?",
        options: [
          { id: "qc-inflation-18-20-opt-a", text: "About +1.3% — you're slightly outpacing inflation, modest real gain", isCorrect: true, tone: "neutral" },
          { id: "qc-inflation-18-20-opt-b", text: "+4.5% — the nominal interest rate quoted by the bank is exactly equal to your real purchasing-power gain", isCorrect: false, tone: "neutral" },
          { id: "qc-inflation-18-20-opt-c", text: "-3.2% — the inflation rate fully cancels out your interest, so your real purchasing power drops by the inflation rate", isCorrect: false, tone: "neutral" },
          { id: "qc-inflation-18-20-opt-d", text: "+7.7% — you simply add the nominal interest rate and the inflation rate together to calculate your real return", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Real return = nominal return − inflation. A 4.5% account in a 3.2% inflation world only grows your purchasing power by ~1.3%. This is why investors compare yields to inflation, not to zero — and why long-horizon money usually needs equities to beat inflation by a meaningful margin.",
        xpReward: 42,
        coinReward: 30,
      },
    },
  },

  // ── 8. Business profit ───────────────────────────────────────────────────
  {
    id: "qc-business-profit",
    world: "Business Factory",
    baseConcept: "Business profit",
    buildingUnlocked: "Lemonade Stand",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Lemonade Stand Math",
        scenario:
          "You spent $10 on lemons, sugar, and cups. You sold all your lemonade for $25. How much profit did you make?",
        options: [
          { id: "qc-business-profit-10-13-opt-a", text: "$25 — the total amount all the customers paid you is what counts as your profit from the stand", isCorrect: false, tone: "neutral" },
          { id: "qc-business-profit-10-13-opt-b", text: "$15 — profit is what's left after costs", isCorrect: true, tone: "neutral" },
          { id: "qc-business-profit-10-13-opt-c", text: "$10 — the amount you spent on supplies is your profit since that's the money you put into the business", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Profit is what's left after you pay for what you needed to make your product. Sales − costs = profit.",
        xpReward: 15,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Sneaker Resale Margin",
        scenario:
          "You bought a pair of limited sneakers for $180 and resold them for $260. Shipping cost you $15 and the marketplace took a $20 fee. What was your profit?",
        options: [
          { id: "qc-business-profit-14-17-opt-a", text: "$45 — sale minus everything (cost, shipping, fees)", isCorrect: true, tone: "neutral" },
          { id: "qc-business-profit-14-17-opt-b", text: "$80 — subtract what you originally paid for the sneakers from the resale price to find your profit", isCorrect: false, tone: "neutral" },
          { id: "qc-business-profit-14-17-opt-c", text: "$260 — the full amount the buyer paid you is your total profit since that's all the money you received", isCorrect: false, tone: "neutral" },
          { id: "qc-business-profit-14-17-opt-d", text: "$0 — all the costs together add up to exactly $260, meaning you made absolutely nothing on the deal", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Real profit subtracts ALL costs, not just what you paid for inventory. Fees, shipping, and taxes eat into margin — beginners often forget these and overestimate how much they actually made.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Gross vs Net Margin",
        scenario:
          "Your small online store had $50,000 in revenue. Cost of goods sold: $30,000. Operating expenses (ads, shipping, software): $12,000. Taxes: $2,000. What's your net profit margin?",
        options: [
          { id: "qc-business-profit-18-20-opt-a", text: "40% — that's gross margin, not net", isCorrect: false, tone: "neutral" },
          { id: "qc-business-profit-18-20-opt-b", text: "12% — net profit ($6,000) ÷ revenue ($50,000)", isCorrect: true, tone: "neutral" },
          { id: "qc-business-profit-18-20-opt-c", text: "60% — revenue minus COGS divided by COGS", isCorrect: false, tone: "neutral" },
          { id: "qc-business-profit-18-20-opt-d", text: "16% — operating margin without taxes", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Gross margin (revenue − COGS) shows production efficiency: 40% here. Operating margin subtracts overhead. Net margin subtracts everything including tax: $6,000 ÷ $50,000 = 12%. Investors look at all three to understand where a business creates and loses value.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 9. Risk vs return ────────────────────────────────────────────────────
  {
    id: "qc-risk-return",
    world: "Investment Island",
    baseConcept: "Risk vs return",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Sure $5 or Maybe $20?",
        scenario:
          "A friend offers two games: take a guaranteed $5, OR flip a coin — heads you win $20, tails you win $0. Which is the SAFE choice?",
        options: [
          { id: "qc-risk-return-10-13-opt-a", text: "Take the guaranteed $5 — no risk", isCorrect: true, tone: "neutral" },
          { id: "qc-risk-return-10-13-opt-b", text: "Flip the coin for a chance at the bigger $20 prize since the expected payout is actually higher", isCorrect: false, tone: "neutral" },
          { id: "qc-risk-return-10-13-opt-c", text: "Walk away without taking either option since both games feel like too much uncertainty to deal with", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Safer choices have smaller, more certain rewards. Riskier choices can pay more — but you can also walk away with nothing.",
        xpReward: 15,
        coinReward: 10,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Three Investment Options",
        scenario:
          "You can put $500 into: (A) a savings account at 4%, (B) a diversified index fund expected to average ~8% but bumpy, or (C) one trending crypto coin that could double or crash. You need the money in 5 years.",
        options: [
          { id: "qc-risk-return-14-17-opt-a", text: "Put it all in the savings account at 4% — it never drops in nominal value and the 4% return is guaranteed", isCorrect: false, tone: "save" },
          { id: "qc-risk-return-14-17-opt-b", text: "Index fund at ~8% — accept some bumps for higher long-term return", isCorrect: true, tone: "invest" },
          { id: "qc-risk-return-14-17-opt-c", text: "Put all $500 into the trending crypto coin for a chance to multiply your money significantly in the short term", isCorrect: false, tone: "neutral" },
          { id: "qc-risk-return-14-17-opt-d", text: "Spread it equally across five different meme coins as a diversification strategy to maximize the upside", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Higher expected returns come with higher volatility. With a 5-year horizon, a diversified index fund usually balances risk and return better than pure savings (too low) or one speculative coin (too risky).",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Sharpe Ratio Intuition",
        scenario:
          "Investment A returns 10% per year with high volatility. Investment B returns 8% per year with much less volatility. They're both available. Which is better — and why is the answer 'it depends'?",
        options: [
          { id: "qc-risk-return-18-20-opt-a", text: "B is always better — minimizing risk should always be the primary goal when comparing investment options", isCorrect: false, tone: "invest" },
          { id: "qc-risk-return-18-20-opt-b", text: "A is always better — when choosing between two investments, the higher return always wins outright", isCorrect: false, tone: "neutral" },
          { id: "qc-risk-return-18-20-opt-c", text: "Depends on risk tolerance and horizon — B may have a better risk-adjusted return per unit of volatility", isCorrect: true, tone: "neutral" },
          { id: "qc-risk-return-18-20-opt-d", text: "They're essentially the same — just average their two return figures to get a single number to compare", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Return alone doesn't tell you the quality of an investment — risk-adjusted return does. The Sharpe ratio formalizes this: return per unit of volatility. A higher absolute return at much higher risk may be worse for an investor who can't tolerate big drawdowns or has a short horizon.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 10. Credit card interest ─────────────────────────────────────────────
  {
    id: "qc-credit-card",
    world: "Banking Bay",
    baseConcept: "Credit card interest",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Remember",
        difficulty: "Easy",
        title: "What is a Credit Card?",
        scenario:
          "Your older cousin says 'a credit card lets you spend money you don't have yet — but you have to pay it back later, plus extra.' What's the 'extra' called?",
        options: [
          { id: "qc-credit-card-10-13-opt-a", text: "A bonus spending allowance that the credit card company automatically adds to your account each month", isCorrect: false, tone: "borrow" },
          { id: "qc-credit-card-10-13-opt-b", text: "Interest — the fee for borrowing money", isCorrect: true, tone: "neutral" },
          { id: "qc-credit-card-10-13-opt-c", text: "A reward or profit payment the credit card company gives back to you for using their card regularly", isCorrect: false, tone: "borrow" },
        ],
        explanation:
          "Interest is the price you pay for borrowing. Credit cards can charge a LOT of interest — that's why grown-ups try to pay them off in full each month.",
        xpReward: 12,
        coinReward: 8,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Minimum Payment Trap",
        scenario:
          "You owe $1,000 on a credit card at 24% APR (Annual Percentage Rate). You only pay the $25 minimum each month. How long until you're debt-free?",
        options: [
          { id: "qc-credit-card-14-17-opt-a", text: "About 3 months — minimums knock it out fast", isCorrect: false, tone: "neutral" },
          { id: "qc-credit-card-14-17-opt-b", text: "About 1 year, the math works out evenly", isCorrect: false, tone: "neutral" },
          { id: "qc-credit-card-14-17-opt-c", text: "About 5+ years, and you'll pay over $700 in interest", isCorrect: true, tone: "neutral" },
          { id: "qc-credit-card-14-17-opt-d", text: "Never — but that's fine, it's just a small bill", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Credit card minimums are designed to be small — and to keep you in debt. At 24% APR, paying only the minimum on $1,000 takes years and nearly doubles what you paid. Pay more than the minimum, always.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Carry a Balance vs Invest the Difference",
        scenario:
          "You owe $3,000 on a credit card at 22% APR (Annual Percentage Rate). You also have $3,000 you could invest in an index fund averaging ~8%/yr. What's the smarter move?",
        options: [
          { id: "qc-credit-card-18-20-opt-a", text: "Pay just the minimum monthly payment on the card and invest the bulk of the $3,000 in the market instead", isCorrect: false, tone: "invest" },
          { id: "qc-credit-card-18-20-opt-b", text: "Invest the full $3,000 in index funds — long-term market returns will easily outpace the credit card interest", isCorrect: false, tone: "invest" },
          { id: "qc-credit-card-18-20-opt-c", text: "Split the $3,000 evenly between paying down the credit card balance and investing in the stock market", isCorrect: false, tone: "neutral" },
          { id: "qc-credit-card-18-20-opt-d", text: "Pay off the card — a guaranteed 22% 'return' beats an expected 8%", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "Killing high-interest debt is one of the highest-return moves available — it's a guaranteed, after-tax return equal to your APR. 22% guaranteed beats 8% expected, almost every time. Invest aggressively only AFTER expensive debt is gone.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 11. Pricing power (Business Factory) ─────────────────────────────────
  {
    id: "qc-pricing-power",
    world: "Business Factory",
    baseConcept: "Pricing power",
    buildingUnlocked: "Pricing Power Pavilion",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Evaluate",
        difficulty: "Easy",
        title: "Cookie Stand Price",
        scenario:
          "Your cookies cost you 50¢ each to bake. The kid next door sells plain cookies for $1. Yours have chocolate chips and sprinkles. What price should you try first?",
        options: [
          { id: "qc-pricing-power-10-13-opt-a", text: "$0.50 — just charge what it costs you to make each cookie, since that feels fair to your customers", isCorrect: false, tone: "neutral" },
          { id: "qc-pricing-power-10-13-opt-b", text: "$5.00 — set a really high price and see which customers will actually pay it for your fancy cookies", isCorrect: false, tone: "neutral" },
          { id: "qc-pricing-power-10-13-opt-c", text: "$1.50 — your cookies are nicer, charge a little more", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "When your product is better than the next option, you can charge a little more. That extra is called pricing power. Going way too high usually scares customers away.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Evaluate",
        difficulty: "Medium",
        title: "Custom Tee Shop Pricing",
        scenario:
          "You make custom T-shirts. Cost per shirt is $8. Generic plain tees online sell for $12. Your designs have a small loyal following on Instagram. What price strategy makes the most sense?",
        options: [
          { id: "qc-pricing-power-14-17-opt-a", text: "$10 — deliberately undercut every competitor so you can win customers purely on having the lowest price", isCorrect: false, tone: "neutral" },
          { id: "qc-pricing-power-14-17-opt-b", text: "$60 — price it like a luxury streetwear brand and see how many of your Instagram followers will pay it", isCorrect: false, tone: "neutral" },
          { id: "qc-pricing-power-14-17-opt-c", text: "$12 — match the exact going rate for a plain generic tee so your pricing stays level with the market", isCorrect: false, tone: "invest" },
          { id: "qc-pricing-power-14-17-opt-d", text: "$25 — price for the brand and design value, not the blank shirt", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "Pricing power comes from being different — design, brand, story, community. Competing on price when you have a real differentiator throws away margin you've already earned. Customers who love your style happily pay more than blank-tee shoppers.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Raising Prices in Inflation",
        scenario:
          "You run a small SaaS app. Costs are up 12% this year (cloud, payroll, support). Your competitors raised prices 8-10%. Customer churn is currently low. What's the most defensible move?",
        options: [
          { id: "qc-pricing-power-18-20-opt-a", text: "Raise prices ~10% with clear value messaging and grandfather long-term customers", isCorrect: true, tone: "neutral" },
          { id: "qc-pricing-power-18-20-opt-b", text: "Hold prices completely flat to protect market share and just accept the margin compression as a cost of growth", isCorrect: false, tone: "invest" },
          { id: "qc-pricing-power-18-20-opt-c", text: "Raise prices 30% right away to generate enough revenue to fund your next major product expansion", isCorrect: false, tone: "neutral" },
          { id: "qc-pricing-power-18-20-opt-d", text: "Cut prices 5% across the board to spark a wave of new signups that will offset the lower revenue per user", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Companies with real pricing power pass through cost inflation while preserving customer goodwill: a measured increase, transparent communication, and grandfathering loyal customers. Holding prices flat in a 12% cost environment quietly destroys margin; over-raising risks churn that takes years to win back.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 12. Cash flow vs profit (Business Factory) ───────────────────────────
  {
    id: "qc-cash-vs-profit",
    world: "Business Factory",
    baseConcept: "Cash flow vs profit",
    buildingUnlocked: "Cash Flow Vault",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Analyze",
        difficulty: "Easy",
        title: "Friends Owe You Money",
        scenario:
          "You sold $20 of slime to friends, but 4 of them said 'I'll pay you next week.' You actually have $5 in your pocket. The store wants $7 today for more supplies. Are you stuck?",
        options: [
          { id: "qc-cash-vs-profit-10-13-opt-a", text: "Yes — slime is a bad business idea because the profit margin is too small to be worth the effort anyway", isCorrect: false, tone: "neutral" },
          { id: "qc-cash-vs-profit-10-13-opt-b", text: "No — you already made $20 in sales, so you definitely have more than enough money right now to buy the supplies", isCorrect: false, tone: "spend" },
          { id: "qc-cash-vs-profit-10-13-opt-c", text: "Yes — you only have $5 right now, even though you 'made' $20", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "Money you 'made' on paper is not the same as money you can spend today. What you can actually use right now is called cash. A business can be profitable but still run out of cash if customers haven't paid yet.",
        xpReward: 15,
        coinReward: 10,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Analyze",
        difficulty: "Medium",
        title: "Etsy Shop Cash Crunch",
        scenario:
          "Your Etsy shop had its best month: $1,200 in sales. But you spent $900 on materials upfront, Etsy holds new-seller payouts for 14 days, and rent is due in 3 days. On paper you 'profited' $300. What's the real problem?",
        options: [
          { id: "qc-cash-vs-profit-14-17-opt-a", text: "Cash flow problem — payouts arrive AFTER rent is due, even though the month was profitable", isCorrect: true, tone: "neutral" },
          { id: "qc-cash-vs-profit-14-17-opt-b", text: "No problem — showing $300 in profit on the books means you definitely have the money available to pay rent now", isCorrect: false, tone: "neutral" },
          { id: "qc-cash-vs-profit-14-17-opt-c", text: "Profit problem — the real issue is that $300 of monthly margin is simply too thin a buffer to sustain the business", isCorrect: false, tone: "neutral" },
          { id: "qc-cash-vs-profit-14-17-opt-d", text: "Tax problem — the $1,200 in Etsy revenue has created an unexpected tax liability that's coming due before rent", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Profit and cash flow are different. You can have a profitable month and still be broke when bills hit, because money in the bank lags money 'earned.' Small businesses fail from cash flow problems more often than from lack of profit. Plan around when cash actually arrives.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Profitable but Going Broke",
        scenario:
          "Your B2B startup books $500K in revenue this quarter, $80K of net income on the P&L. But customers pay on net-90 terms, payroll is bi-weekly, and AWS bills are monthly. Your bank balance dropped from $120K to $40K. Which lever helps the most?",
        options: [
          { id: "qc-cash-vs-profit-18-20-opt-a", text: "Raise prices another 20% across all plans — generating more revenue is the primary lever to fix any cash flow issue", isCorrect: false, tone: "neutral" },
          { id: "qc-cash-vs-profit-18-20-opt-b", text: "Shorten payment terms (net-30, deposits, early-pay discounts) to pull cash in faster", isCorrect: true, tone: "neutral" },
          { id: "qc-cash-vs-profit-18-20-opt-c", text: "Take on a high-interest line of credit from a bank to bridge the timing gap and continue growing fast", isCorrect: false, tone: "neutral" },
          { id: "qc-cash-vs-profit-18-20-opt-d", text: "Immediately cut all marketing and growth spending and wait until the bank balance fully recovers on its own", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "A profitable company can die from a cash conversion gap — the time between paying suppliers / payroll and collecting from customers. The cheapest fix is almost always working capital management: shorter terms, deposits, early-pay discounts. Debt buys time but is treating a symptom; pricing changes won't move the cash timing.",
        xpReward: 48,
        coinReward: 34,
      },
    },
  },

  // ── 13. Portfolio rebalancing (Investor's Tower) ───────────────────────
  {
    id: "qc-portfolio-rebalance",
    world: "Investor's Tower",
    baseConcept: "Portfolio rebalancing",
    buildingUnlocked: "Rebalance Workshop",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Apply",
        difficulty: "Easy",
        title: "Two Coin Jars",
        scenario:
          "You started with $50 in a 'safe' jar and $50 in a 'growth' jar. After a year, the safe jar has $52 and the growth jar has $80. Now your jars are uneven. What does 'rebalancing' mean?",
        options: [
          { id: "qc-portfolio-rebalance-10-13-opt-a", text: "Move some money from the bigger jar back to the smaller one to keep them even", isCorrect: true, tone: "neutral" },
          { id: "qc-portfolio-rebalance-10-13-opt-b", text: "Get rid of the smaller jar entirely and just focus on growing the larger jar going forward from now on", isCorrect: false, tone: "neutral" },
          { id: "qc-portfolio-rebalance-10-13-opt-c", text: "Save up new money from your allowance and keep adding it to the smaller jar until both reach exactly $80", isCorrect: false, tone: "save" },
        ],
        explanation:
          "Rebalancing means putting your jars back to the mix you originally chose. It quietly takes money from what grew the most and adds it to what's lagging — locking in some gains.",
        xpReward: 15,
        coinReward: 10,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Stocks Got Too Big",
        scenario:
          "You wanted 70% stocks / 30% bonds. After a great year for stocks, your account is now 85% stocks / 15% bonds. What does rebalancing do?",
        options: [
          { id: "qc-portfolio-rebalance-14-17-opt-a", text: "Moves all your money into stocks since they've been winning and that momentum is likely to keep going", isCorrect: false, tone: "invest" },
          { id: "qc-portfolio-rebalance-14-17-opt-b", text: "Sells some stocks and buys bonds until you're back at 70/30", isCorrect: true, tone: "invest" },
          { id: "qc-portfolio-rebalance-14-17-opt-c", text: "Moves all your money into bonds since they're now underpriced and represent the better value opportunity", isCorrect: false, tone: "invest" },
          { id: "qc-portfolio-rebalance-14-17-opt-d", text: "Does absolutely nothing — the portfolio is performing well so there's no reason to touch the allocation at all", isCorrect: false, tone: "invest" },
        ],
        explanation:
          "Rebalancing forces a 'sell high, buy low' on autopilot. After a hot run, your risk goes UP because the winning asset is overweight. Trimming back to your target keeps your overall risk where you actually want it.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Apply",
        difficulty: "Advanced",
        title: "Annual Rebalance Strategy",
        scenario:
          "Your target allocation is 60% US stocks / 20% international / 20% bonds. After a strong US year, you're at 72/16/12. You can rebalance by selling (taxable in a brokerage account) or by directing new contributions. Best move?",
        options: [
          { id: "qc-portfolio-rebalance-18-20-opt-a", text: "Skip rebalancing entirely — US stock momentum will continue and the allocation drift will self-correct over time", isCorrect: false, tone: "invest" },
          { id: "qc-portfolio-rebalance-18-20-opt-b", text: "Sell US stocks aggressively in your taxable brokerage account to snap immediately back to the 60/20/20 target", isCorrect: false, tone: "invest" },
          { id: "qc-portfolio-rebalance-18-20-opt-c", text: "Direct new contributions toward international and bonds first; only sell-rebalance in tax-advantaged accounts", isCorrect: true, tone: "invest" },
          { id: "qc-portfolio-rebalance-18-20-opt-d", text: "Liquidate everything to cash and rebuild the entire allocation strategy from the ground up next quarter", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Disciplined rebalancing controls risk drift, but HOW you rebalance affects after-tax return. In taxable accounts, prefer 'rebalancing with new money' to avoid capital gains taxes. In IRAs/401(k)s, sell-rebalancing is tax-free. Combining both is the optimal real-world approach.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 14. Asset allocation (Investor's Tower) ────────────────────────────
  {
    id: "qc-asset-allocation",
    world: "Investor's Tower",
    baseConcept: "Asset allocation",
    buildingUnlocked: "Allocation Atelier",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Evaluate",
        difficulty: "Easy",
        title: "Snack Plate Mix",
        scenario:
          "Imagine your money is a snack plate. Some snacks are exciting but messy (could spill — like stocks). Some are safe and boring (like crackers — bonds). Some are just water (cash). For a young kid, what's a good mix?",
        options: [
          { id: "qc-asset-allocation-10-13-opt-a", text: "Just water — it's the safest option and you never have to worry about spilling anything at all", isCorrect: false, tone: "neutral" },
          { id: "qc-asset-allocation-10-13-opt-b", text: "Mostly exciting snacks, a little of the safe stuff, a sip of water", isCorrect: true, tone: "neutral" },
          { id: "qc-asset-allocation-10-13-opt-c", text: "All exciting snacks, no safe food, no water — go for the biggest and messiest plate you can fill up", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Asset allocation is the MIX of investment types you own. Young people have lots of time, so they can take more 'spill risk' (stocks) for bigger long-term growth — with a little safe stuff and a little cash for surprises.",
        xpReward: 15,
        coinReward: 10,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Evaluate",
        difficulty: "Medium",
        title: "Your First Roth IRA Mix",
        scenario:
          "You opened a Roth IRA at age 16. You won't touch this money for 40+ years. Three options: (A) 100% short-term bonds, (B) 90% stocks / 10% bonds, (C) 100% one trending tech stock. Best fit for a 40-year horizon?",
        options: [
          { id: "qc-asset-allocation-14-17-opt-a", text: "C — concentrate the entire Roth into the single hottest tech stock to maximize your long-term upside potential", isCorrect: false, tone: "invest" },
          { id: "qc-asset-allocation-14-17-opt-b", text: "A — bonds are always the safest choice, so they're the best option for any long-term retirement account", isCorrect: false, tone: "invest" },
          { id: "qc-asset-allocation-14-17-opt-c", text: "B — heavy stock allocation matches your long horizon and ability to ride out bumps", isCorrect: true, tone: "invest" },
          { id: "qc-asset-allocation-14-17-opt-d", text: "Equal third in each — diversification always means splitting your money exactly evenly across however many options exist", isCorrect: false, tone: "neutral" },
        ],
        explanation:
          "Asset allocation should match your time horizon and risk tolerance. With 40 years, short-term volatility doesn't matter — long-run stock returns historically beat bonds and cash by a wide margin. 'Safe' bonds for a 40-year horizon often LOSE to inflation. One concentrated stock isn't allocation — it's a single bet.",
        xpReward: 32,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Three-Bucket Allocation",
        scenario:
          "You have $20,000 saved. Goals: $3K emergency fund (need anytime), $7K for grad school in 3 years, $10K for retirement in 40+ years. Same allocation for all three?",
        options: [
          { id: "qc-asset-allocation-18-20-opt-a", text: "Put all three buckets into a target-date 2065 fund and let the automatic glide path handle the asset allocation decisions", isCorrect: false, tone: "neutral" },
          { id: "qc-asset-allocation-18-20-opt-b", text: "Put all three buckets into a single global stock index fund since its broad diversification handles any time-horizon differences", isCorrect: false, tone: "invest" },
          { id: "qc-asset-allocation-18-20-opt-c", text: "Put all three buckets into a savings account since preserving principal is always the safest approach no matter the goal", isCorrect: false, tone: "save" },
          { id: "qc-asset-allocation-18-20-opt-d", text: "Different mix per bucket — cash/HYSA (High-Yield Savings Account) for emergency, conservative mix for 3-year goal, growth-heavy for 40-year goal", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "Asset allocation is goal-specific, not portfolio-wide. Money you'll spend in <5 years should mostly avoid market volatility (HYSA, short bonds, T-bills). Long-horizon retirement money should lean heavily into equities. Lumping everything into one allocation either over-risks short-term goals or under-invests long-term ones.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 15. The compounding curve (Investor's Tower) ───────────────────────
  {
    id: "qc-compounding-curve",
    world: "Investor's Tower",
    baseConcept: "Compound growth over time",
    buildingUnlocked: "Compounding Curve Conservatory",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Apply",
        difficulty: "Easy",
        title: "The Doubling Penny",
        scenario:
          "Choose: (A) $100 today, OR (B) one penny that DOUBLES every day for 30 days. Which is way better at the end?",
        options: [
          { id: "qc-compounding-curve-10-13-opt-a", text: "They end up about the same amount — a doubling penny over 30 days can't possibly beat a solid $100 bill", isCorrect: false, tone: "neutral" },
          { id: "qc-compounding-curve-10-13-opt-b", text: "A — $100 in hand is obviously worth far more than a single penny no matter how many times it doubles", isCorrect: false, tone: "neutral" },
          { id: "qc-compounding-curve-10-13-opt-c", text: "B — a doubling penny ends up worth over $5 million by day 30", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "When something doubles, then doubles AGAIN on the new bigger amount, it grows shockingly fast at the end. That's compounding. In real money, growth is slower per year — but the same surprise effect shows up over decades.",
        xpReward: 18,
        coinReward: 14,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Start Now or Start Later?",
        scenario:
          "Anna invests $100/month from age 16 to 26 (10 years), then stops. Ben starts at 26 and invests $100/month until age 65 (39 years). Both earn ~8%/yr. Who has more at 65?",
        options: [
          { id: "qc-compounding-curve-14-17-opt-a", text: "Neither ends up with much — markets always crash before retirement age and wipe out decades of accumulated gains", isCorrect: false, tone: "neutral" },
          { id: "qc-compounding-curve-14-17-opt-b", text: "Ben — he invested for nearly four times as many years of contributions, so his total balance must be much larger", isCorrect: false, tone: "neutral" },
          { id: "qc-compounding-curve-14-17-opt-c", text: "They tie — since both earned the exact same 8% annual return, total years of investing can't make a difference", isCorrect: false, tone: "neutral" },
          { id: "qc-compounding-curve-14-17-opt-d", text: "Anna — even though she invested less total, her money compounded for ~50 years", isCorrect: true, tone: "neutral" },
        ],
        explanation:
          "Time matters more than amount in compounding. Anna's $12,000 invested early grows to ~$200K+ by 65. Ben's $46,800 invested later grows to ~$155K. The early decade did MORE work than the next 4 decades. That's why starting young is the single biggest investing advantage.",
        xpReward: 35,
        coinReward: 25,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Apply",
        difficulty: "Advanced",
        title: "Maxing the Roth at 22",
        scenario:
          "You can max your Roth IRA ($7,000/yr) starting at 22 OR wait until 32 to start. Both stop contributing at 67 and assume ~8% real return. Roughly how much MORE will the early-start path have at 67?",
        options: [
          { id: "qc-compounding-curve-18-20-opt-a", text: "Roughly 2-3x more — the early decade compounds for 45 extra years", isCorrect: true, tone: "neutral" },
          { id: "qc-compounding-curve-18-20-opt-b", text: "About 25% more at most — an early start helps slightly but the advantage is modest and not truly life-changing", isCorrect: false, tone: "neutral" },
          { id: "qc-compounding-curve-18-20-opt-c", text: "Essentially the same amount — since both use an identical 8% return, total contributions are the only thing that matters", isCorrect: false, tone: "neutral" },
          { id: "qc-compounding-curve-18-20-opt-d", text: "Less — starting later actually helps you avoid decades of market volatility and leads to a better final outcome", isCorrect: false, tone: "invest" },
        ],
        explanation:
          "Starting at 22 instead of 32 with maxed Roth contributions and an 8% real return is the difference between roughly $2.7M and roughly $1.0-1.1M at 67 — the early decade does more for your final balance than ANY single later decade. The cost of waiting isn't 10 years of contributions; it's a multiple of your final wealth.",
        xpReward: 48,
        coinReward: 34,
      },
    },
  },
];

// ─── Main Story event concepts (5 concepts × 3 age variants = 15 events) ────

export const EVENT_CONCEPTS: EventConcept[] = [
  // ── 1. Inflation Spike (macro) ────────────────────────────────────────────
  {
    id: "ec-inflation-spike",
    category: "inflation",
    turnType: "macro",
    baseConcept: "Inflation spike",
    icon: "📈",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Prices Go Up",
        story:
          "Snacks, games, and school supplies cost more this month. Your kingdom's coins do not buy as much as before.",
        choices: [
          {
            label: "Save a little more and spend less on extras",
            emoji: "🐷",
            style: "smart",
            delta: { savings: 5, cash: -2, health: 5, mood: -2, risk: -4 },
            consequence:
              "Smart move. Your kingdom adjusts and stays steady while prices climb.",
          },
          {
            label: "Spend all your coins before prices rise more",
            emoji: "🛒",
            style: "risky",
            delta: { cash: -8, mood: 3, health: -5, risk: 5 },
            consequence:
              "Citizens cheered today, but the treasury is empty for the next surprise.",
          },
          {
            label: "Borrow coins from the kingdom bank",
            emoji: "💳",
            style: "risky",
            delta: { cash: 5, debt: 8, risk: 8, health: -4 },
            consequence:
              "You have coins again — but now you owe more than you had to begin with.",
          },
        ],
        educational:
          "When prices go up, your money buys less. Saving and choosing carefully helps your kingdom stay safe.",
        realLife:
          "Even small price changes add up. Families who notice and adjust early avoid running out of money.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Analyze",
        difficulty: "Medium",
        title: "Inflation Spike",
        story:
          "Food, gas, and subscription prices rise. Your part-time income hasn't increased yet, so your monthly budget is under pressure.",
        choices: [
          {
            label: "Cut non-essentials and protect your emergency fund",
            emoji: "✂️",
            style: "safe",
            delta: { savings: 4, health: 4, mood: -3, risk: -3 },
            consequence:
              "You trim the fat. Savings hold, mood dips a bit, but the kingdom is steady.",
          },
          {
            label: "Use a credit card to keep spending the same",
            emoji: "💳",
            style: "risky",
            delta: { debt: 10, risk: 9, mood: 2, health: -6 },
            consequence:
              "Lifestyle stays — but debt and risk just spiked. Interest will compound.",
          },
          {
            label: "Stop saving entirely and hope prices fall",
            emoji: "🤞",
            style: "risky",
            delta: { savings: -8, health: -5, risk: 6 },
            consequence:
              "Hope is not a strategy. Your safety net just shrank as costs keep rising.",
          },
          {
            label: "Review the budget AND look for ways to grow income",
            emoji: "📊",
            style: "smart",
            delta: { health: 6, opportunity: 5, savings: 3, mood: -1, risk: -4 },
            consequence:
              "Best move. You attack both sides of the equation — costs and earnings.",
          },
        ],
        educational:
          "Inflation reduces purchasing power. The strongest response combines budgeting, protecting savings, and growing income.",
        realLife:
          "When inflation jumps, the people who fare best don't just cut — they also raise income through hours, raises, or side work.",
        xpReward: 28,
        coinReward: 20,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Inflation Surprise",
        story:
          "Inflation comes in hotter than expected. Rent, groceries, and transit are rising. Markets now expect interest rates to stay higher for longer.",
        choices: [
          {
            label: "Rebuild budget, preserve liquidity, delay non-essentials",
            emoji: "🛡️",
            style: "smart",
            delta: { cash: 3, savings: 5, health: 7, risk: -5, opportunity: 2 },
            consequence:
              "Best response. Liquidity preserved, expenses controlled, debt avoided.",
          },
          {
            label: "Move all cash into volatile assets to outrun inflation",
            emoji: "🚀",
            style: "risky",
            delta: { investment: 8, risk: 12, health: -4, cash: -8 },
            consequence:
              "You chased return into a higher-rate environment. Drawdown risk just spiked.",
          },
          {
            label: "Use credit cards to smooth spending until inflation falls",
            emoji: "💳",
            style: "risky",
            delta: { debt: 12, risk: 10, health: -7 },
            consequence:
              "Carrying balances at 20%+ APR while inflation runs ~5% is a losing trade.",
          },
          {
            label: "Ignore it — inflation only affects older adults",
            emoji: "🙈",
            style: "risky",
            delta: { health: -8, risk: 7, mood: -2 },
            consequence:
              "Reality bites. Your real purchasing power quietly eroded this turn.",
          },
        ],
        educational:
          "Higher inflation reduces purchasing power and can keep interest rates elevated. Preserving liquidity, controlling expenses, and avoiding high-interest debt builds resilience.",
        realLife:
          "In high-inflation periods, household resilience is built more by expense discipline and liquidity than by reaching for higher-risk investments.",
        xpReward: 42,
        coinReward: 30,
      },
    },
  },

  // ── 2. Market Drop (investment) ──────────────────────────────────────────
  {
    id: "ec-market-drop",
    category: "market",
    turnType: "investment",
    baseConcept: "Market drop",
    icon: "📉",
    vibe: "storm",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Your Coin Jar Shrinks",
        story:
          "Some of your investment coins lost value this week. The total dropped a little.",
        choices: [
          {
            label: "Don't panic — leave it alone and wait",
            emoji: "🧘",
            style: "smart",
            delta: { investment: 3, mood: -2, health: 4, risk: -3 },
            consequence:
              "Patience pays. The drop was temporary and your kingdom held steady.",
          },
          {
            label: "Sell everything immediately so it can't drop more",
            emoji: "🏃",
            style: "risky",
            delta: { cash: 4, investment: -10, health: -3, risk: 4 },
            consequence:
              "You locked in the loss. The market bounced back next week.",
          },
          {
            label: "Add a little more while prices are lower",
            emoji: "🛒",
            style: "balanced",
            delta: { cash: -5, investment: 7, opportunity: 3, risk: 2 },
            consequence:
              "Brave! You bought 'on sale' and your kingdom grew when prices rose again.",
          },
        ],
        educational:
          "Investments go up AND down. Selling at the bottom turns a paper loss into a real one.",
        realLife:
          "The biggest investing mistake is selling in fear during a drop. Patience usually wins.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Market Drop",
        story:
          "Stocks fall 15% this month. The portfolio you've been growing for college is suddenly worth less on paper.",
        choices: [
          {
            label: "Stay the course — keep contributing on schedule",
            emoji: "🧘",
            style: "smart",
            delta: { investment: 5, savings: 2, health: 5, risk: -4, opportunity: 3 },
            consequence:
              "Discipline wins. Auto-contributions buy more shares at lower prices.",
          },
          {
            label: "Sell everything to stop the bleeding",
            emoji: "🏃",
            style: "risky",
            delta: { cash: 6, investment: -14, opportunity: -6, risk: 5 },
            consequence:
              "You crystallized the loss and missed the recovery a few months later.",
          },
          {
            label: "Double down — go all-in with savings AND a credit card",
            emoji: "🎰",
            style: "risky",
            delta: { investment: 10, debt: 8, risk: 12, savings: -8 },
            consequence:
              "Big bet. If stocks recover you win — if they fall further you're underwater AND in debt.",
          },
          {
            label: "Pause new contributions and wait for things to 'feel safer'",
            emoji: "⏸️",
            style: "safe",
            delta: { cash: 3, investment: -3, opportunity: -4, mood: 1 },
            consequence:
              "Waiting feels safe but you missed the rebound. Time in the market beats timing it.",
          },
        ],
        educational:
          "Market drops are normal — historically they recover. Selling locks in losses; staying the course and continuing to invest tends to pay off over years.",
        realLife:
          "Investors who sell during dips often underperform those who do nothing — by a wide margin over decades.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Bear Market Decision",
        story:
          "The S&P 500 is down 22% from its peak — officially a bear market. Your long-term portfolio is bleeding paper losses. Your time horizon is decades.",
        choices: [
          {
            label: "Continue dollar-cost averaging on schedule, rebalance to target weights",
            emoji: "⚖️",
            style: "smart",
            delta: { investment: 6, savings: 2, health: 7, risk: -4, opportunity: 5 },
            consequence:
              "Textbook response. DCA buys more units at lower prices; rebalancing forces 'sell high, buy low.'",
          },
          {
            label: "Sell to cash — you'll get back in when it 'feels safer'",
            emoji: "💸",
            style: "risky",
            delta: { cash: 8, investment: -16, opportunity: -8, risk: 4 },
            consequence:
              "Market timing rarely works. Most rebounds happen in just a handful of days you'd miss.",
          },
          {
            label: "Increase leverage to maximize the eventual recovery",
            emoji: "📈",
            style: "aggressive",
            delta: { investment: 12, debt: 10, risk: 14, cash: -6 },
            consequence:
              "Leverage cuts both ways. Margin calls force sales at the worst possible time.",
          },
          {
            label: "Tax-loss harvest while staying invested in similar assets",
            emoji: "🧾",
            style: "smart",
            delta: { investment: 4, cash: 3, opportunity: 6, risk: -3, health: 4 },
            consequence:
              "Sophisticated move. You banked tax losses without missing the recovery.",
          },
        ],
        educational:
          "Bear markets test discipline. With a long horizon, continuing to invest on schedule, rebalancing to target allocation, and harvesting tax losses are all evidence-based moves. Going to cash and 'waiting' usually destroys long-term returns.",
        realLife:
          "Missing just the 10 best market days over 20 years can cut your final wealth in half. Time in the market beats timing the market.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 3. Surprise Expense (personal) ───────────────────────────────────────
  {
    id: "ec-surprise-expense",
    category: "personal",
    turnType: "personal",
    baseConcept: "Surprise expense",
    icon: "💥",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Apply",
        difficulty: "Easy",
        title: "Broken Bike Wheel",
        story:
          "Your bike's wheel just broke. Repairs cost 20 coins. You weren't planning for this.",
        choices: [
          {
            label: "Use coins from your savings jar to fix it",
            emoji: "🐷",
            style: "smart",
            delta: { savings: -6, cash: -2, health: 7, mood: 3, risk: -4 },
            consequence:
              "Glad you saved! The bike is fixed and your kingdom barely felt it.",
          },
          {
            label: "Skip lunches all week to save the coins",
            emoji: "🥪",
            style: "risky",
            delta: { cash: -2, mood: -8, health: -6 },
            consequence:
              "You got the coins — but now you're hungry and tired.",
          },
          {
            label: "Borrow coins from a friend",
            emoji: "🤝",
            style: "risky",
            delta: { cash: 5, debt: 6, risk: 5, mood: -2 },
            consequence:
              "Now you owe your friend. You'll have to pay it back next week.",
          },
        ],
        educational:
          "Surprises happen. Saving a little ahead of time means you're ready when they do.",
        realLife:
          "Even kids who set aside small amounts for surprises feel calmer when something breaks.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Car Repair Surprise",
        story:
          "Your car needs a $400 repair to pass inspection. You weren't expecting this and your part-time pay is already spoken for this month.",
        choices: [
          {
            label: "Pull from your emergency fund — exactly what it's for",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: -10, cash: -4, health: 8, risk: -5, opportunity: 2 },
            consequence:
              "Your emergency fund did its job. The kingdom is intact and stress-free.",
          },
          {
            label: "Put it on a credit card and pay later",
            emoji: "💳",
            style: "risky",
            delta: { debt: 12, risk: 8, health: -4 },
            consequence:
              "Card balance just jumped. At 22% APR this $400 will cost a lot more than $400.",
          },
          {
            label: "Skip the repair and drive carefully",
            emoji: "🤞",
            style: "risky",
            delta: { cash: 0, risk: 10, health: -6, mood: -3 },
            consequence:
              "Risky choice. A bigger problem could now turn into a much larger bill.",
          },
          {
            label: "Pick up extra shifts this month to cover it without debt",
            emoji: "💪",
            style: "balanced",
            delta: { cash: -2, savings: -4, opportunity: 4, mood: -2, health: 5, risk: -3 },
            consequence:
              "You earned your way through it. Tiring, but no debt and savings mostly intact.",
          },
        ],
        educational:
          "An emergency fund exists for moments like this. Without one, surprises usually become debt.",
        realLife:
          "Most adults face an unexpected $400+ expense every couple of years. Those without a buffer end up financing it at high interest.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Medical Bill Shock",
        story:
          "A $1,500 medical bill arrives unexpectedly after a clinic visit. Your emergency fund covers it, but barely. Rent is due in 2 weeks.",
        choices: [
          {
            label: "Pay from emergency fund, then rebuild it aggressively over the next 3 months",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: -14, cash: -3, health: 8, risk: -4, opportunity: 3 },
            consequence:
              "Correct play. Emergency fund did its job. Rebuild plan keeps you resilient.",
          },
          {
            label: "Negotiate a payment plan with the provider — most will offer 0% interest",
            emoji: "🤝",
            style: "smart",
            delta: { cash: -4, savings: -3, health: 6, opportunity: 4, risk: -3 },
            consequence:
              "Smart negotiation. You preserved liquidity and avoided high-interest debt.",
          },
          {
            label: "Charge it to a credit card and carry the balance",
            emoji: "💳",
            style: "risky",
            delta: { debt: 14, risk: 11, health: -6, savings: 2 },
            consequence:
              "Carrying $1,500 at 22% APR turns a one-time bill into months of compounding interest.",
          },
          {
            label: "Ignore the bill — they'll forget eventually",
            emoji: "🙈",
            style: "risky",
            delta: { debt: 8, risk: 12, health: -8, mood: -3 },
            consequence:
              "Unpaid medical bills hit your credit and grow. They don't forget.",
          },
        ],
        educational:
          "Many medical and service providers offer interest-free payment plans on request — almost no one asks. Pair that with your emergency fund and you can absorb shocks without spiraling into high-interest debt.",
        realLife:
          "Roughly 40% of US adults can't cover a $1,000 surprise from cash. The fix isn't earning more — it's deliberately building liquidity before you need it.",
        xpReward: 42,
        coinReward: 30,
      },
    },
  },

  // ── 4. AI Productivity Boom (business) ───────────────────────────────────
  {
    id: "ec-ai-boom",
    category: "tech",
    turnType: "business",
    baseConcept: "AI productivity boom",
    icon: "🤖",
    vibe: "sun",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "A New Helpful Robot",
        story:
          "A new helper-robot can do some of your kingdom's chores faster and cheaper. What do you do?",
        choices: [
          {
            label: "Use the robot for the boring chores so people can do fun, creative work",
            emoji: "🎨",
            style: "smart",
            delta: { business: 8, opportunity: 6, mood: 5, health: 4 },
            consequence:
              "Citizens love their new free time. The kingdom gets more done.",
          },
          {
            label: "Ignore the robot — old ways are best",
            emoji: "🙈",
            style: "safe",
            delta: { opportunity: -5, business: -3, risk: 3 },
            consequence:
              "Other kingdoms zoom past. You missed a free upgrade.",
          },
          {
            label: "Replace ALL workers with robots immediately",
            emoji: "⚠️",
            style: "risky",
            delta: { business: 5, mood: -10, health: -6, risk: 8 },
            consequence:
              "Citizens are upset and unsettled. Money up, but happiness down.",
          },
        ],
        educational:
          "New tools can help us do more. The smart move is usually to use them for the boring parts so people can focus on fun, creative things.",
        realLife:
          "Every generation gets new tools. The kids who learn to USE them tend to do well later.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "AI Side Hustle",
        story:
          "AI tools just made it easy to start a side hustle: design logos, edit videos, write product descriptions. Many teens are trying it.",
        choices: [
          {
            label: "Pick ONE skill, learn the AI tools deeply, charge for real work",
            emoji: "🎯",
            style: "smart",
            delta: { business: 8, opportunity: 8, cash: 4, health: 4, mood: 3 },
            consequence:
              "Focused effort pays. Real clients, real income, real skills.",
          },
          {
            label: "Try every tool every week, never finish anything",
            emoji: "🌀",
            style: "risky",
            delta: { mood: -3, health: -3, opportunity: -2, cash: 0 },
            consequence:
              "Lots of motion, no results. The tools change weekly — but you never shipped.",
          },
          {
            label: "Spend $200 on premium AI subscriptions before any clients",
            emoji: "💳",
            style: "risky",
            delta: { cash: -8, debt: 4, risk: 5, business: 1 },
            consequence:
              "Paid for tools you barely used. Most free tiers would have been fine to start.",
          },
          {
            label: "Ignore AI completely — it's a fad",
            emoji: "🙈",
            style: "safe",
            delta: { opportunity: -8, business: -3, risk: 4 },
            consequence:
              "Friends are landing gigs and learning fast. You're falling behind.",
          },
        ],
        educational:
          "New technology rewards people who pick a focused use case, ship real work, and get paid. Tool-hopping looks productive but produces nothing.",
        realLife:
          "Teens earning real money with AI tools today are the ones who picked one niche, got good, and asked clients to pay.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "AI Productivity Wave",
        story:
          "AI tools are transforming entire industries. Some jobs are shrinking, new ones are emerging, and productivity per worker is jumping in software, marketing, and design.",
        choices: [
          {
            label: "Invest in deep skill in your field PLUS proficiency with AI tools — become irreplaceable for now",
            emoji: "🧠",
            style: "smart",
            delta: { business: 10, opportunity: 12, investment: 4, health: 6, risk: -3 },
            consequence:
              "Best-positioned for the new economy. Skill + tooling = leverage.",
          },
          {
            label: "Quit your day plans, go all-in on building an AI startup",
            emoji: "🚀",
            style: "aggressive",
            delta: { business: 6, opportunity: 8, cash: -10, debt: 6, risk: 14 },
            consequence:
              "High risk, high upside. Most fail — but some don't. Runway matters.",
          },
          {
            label: "Buy a basket of AI-related stocks with your savings",
            emoji: "📈",
            style: "risky",
            delta: { investment: 8, savings: -8, risk: 10, opportunity: 2 },
            consequence:
              "Concentrated bet on a hot theme. Valuations are stretched and timing matters.",
          },
          {
            label: "Ignore the trend — your industry won't be affected",
            emoji: "🙈",
            style: "risky",
            delta: { opportunity: -10, business: -5, risk: 8, health: -3 },
            consequence:
              "Disruption rarely sends a warning shot. Skills atrophy fast in a moving market.",
          },
        ],
        educational:
          "Major productivity waves create winners (those who combine domain skill + new tooling) and losers (those who ignore them or speculate without expertise). The most durable bet is usually on your own skill stack, not on hot stocks.",
        realLife:
          "From electricity to the internet, the people who benefited most were the ones who learned to USE the new tech in their existing field — not just buy stocks of the companies making it.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 5. Rate Hike Thunder (macro) ─────────────────────────────────────────
  {
    id: "ec-rate-hike",
    category: "geopolitical",
    turnType: "macro",
    baseConcept: "Interest rate hike",
    icon: "⛈️",
    vibe: "storm",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Understand",
        difficulty: "Easy",
        title: "Borrowing Costs More",
        story:
          "The kingdom bank says it now charges MORE to borrow coins. People who already borrowed have to pay more each month.",
        choices: [
          {
            label: "Don't borrow new coins right now",
            emoji: "🛑",
            style: "smart",
            delta: { debt: -3, savings: 4, health: 5, risk: -3 },
            consequence:
              "Smart wait. Borrowing later when rates drop will be cheaper.",
          },
          {
            label: "Borrow a lot of coins now, just in case",
            emoji: "💳",
            style: "risky",
            delta: { cash: 6, debt: 12, risk: 9, health: -5 },
            consequence:
              "Now you owe coins AT a higher cost every month. Tough trade.",
          },
          {
            label: "Save more coins so you don't NEED to borrow",
            emoji: "🐷",
            style: "smart",
            delta: { savings: 8, cash: -3, health: 6, risk: -4 },
            consequence:
              "Excellent. The savings cushion keeps you safe from needing a loan.",
          },
        ],
        educational:
          "When borrowing costs go up, taking out loans gets more expensive. Saving becomes more rewarding.",
        realLife:
          "Even small interest changes affect family budgets — like car payments or mortgages.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Analyze",
        difficulty: "Medium",
        title: "Rate Hike Thunder",
        story:
          "The Fed raised interest rates again. Credit cards, car loans, and mortgages all just got more expensive. Savings accounts pay a bit more.",
        choices: [
          {
            label: "Pay down credit card balances faster — they cost more now",
            emoji: "✂️",
            style: "smart",
            delta: { debt: -10, savings: -2, health: 7, risk: -5, opportunity: 2 },
            consequence:
              "Smart prioritization. Killing high-interest debt during rate hikes is a guaranteed win.",
          },
          {
            label: "Take out a new car loan before rates go even higher",
            emoji: "🚗",
            style: "risky",
            delta: { cash: 6, debt: 14, risk: 9, health: -4 },
            consequence:
              "You added a big new payment when rates are elevated. Tough math for years.",
          },
          {
            label: "Move emergency fund into a high-yield savings account",
            emoji: "🏦",
            style: "smart",
            delta: { savings: 8, cash: -2, opportunity: 4, health: 4, risk: -2 },
            consequence:
              "Free upgrade. Same liquidity, more interest earned.",
          },
          {
            label: "Ignore it — interest rates don't affect teenagers",
            emoji: "🙈",
            style: "risky",
            delta: { health: -4, risk: 5 },
            consequence:
              "They actually do — through your parents' costs, your future loans, and your savings rate.",
          },
        ],
        educational:
          "Rate hikes make borrowing cost more and saving pay more. The right move is to lean into the change: pay down expensive debt, move savings to higher-yielding accounts.",
        realLife:
          "When rates jumped in 2022-2023, savers who moved to high-yield accounts earned 5%+ — vs. 0.01% in big-bank checking. Same money, very different outcomes.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Higher-for-Longer",
        story:
          "The central bank signals rates will stay elevated for several more quarters. Bond prices fell, growth stocks pulled back, and your variable-rate debt costs just rose.",
        choices: [
          {
            label: "Refinance variable debt to fixed where possible, keep cash in HYSA / short T-bills",
            emoji: "🛡️",
            style: "smart",
            delta: { debt: -8, savings: 6, cash: 4, opportunity: 4, risk: -5, health: 6 },
            consequence:
              "Sophisticated response. Locked in lower fixed rates and earned more on idle cash.",
          },
          {
            label: "Pile into long-duration bonds expecting rates to fall",
            emoji: "🎯",
            style: "aggressive",
            delta: { investment: 6, cash: -8, risk: 10, opportunity: 3 },
            consequence:
              "Big bet on rate timing. If 'higher-for-longer' continues, bond prices keep falling.",
          },
          {
            label: "Take out a HELOC to invest in stocks — leveraged returns",
            emoji: "🎰",
            style: "risky",
            delta: { investment: 8, debt: 14, risk: 14, health: -6 },
            consequence:
              "Leverage at high rates is dangerous. Margin calls in a drawdown can wipe you out.",
          },
          {
            label: "Sell all stocks and sit in cash until things calm down",
            emoji: "💸",
            style: "safe",
            delta: { cash: 8, investment: -10, opportunity: -6, mood: 2 },
            consequence:
              "Cash feels safe but you're now timing the market. Most rebounds happen before things 'feel safe.'",
          },
        ],
        educational:
          "In a higher-for-longer rate environment, refinancing variable to fixed, holding short-duration cash equivalents, and avoiding leverage are evidence-based moves. Trying to call the exact rate-cut cycle has historically been a losing trade.",
        realLife:
          "Investors who tried to time the 2022-2024 rate cycle by piling into long bonds early lost double-digit percentages. Boring moves — refinance, HYSA, short T-bills — quietly outperformed.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 6. Income Shock (personal) ───────────────────────────────────────────
  {
    id: "ec-income-shock",
    category: "personal",
    turnType: "personal",
    baseConcept: "Sudden income drop",
    icon: "💸",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Apply",
        difficulty: "Easy",
        title: "Allowance Cut",
        story:
          "Your allowance just got cut in half this month because the family needs to be careful. Your weekly coins are smaller for now.",
        choices: [
          {
            label: "Make a smaller spending plan and save what you can",
            emoji: "📋",
            style: "smart",
            delta: { savings: 4, cash: -2, health: 6, mood: -2, risk: -3 },
            consequence:
              "Smart adjusting. You stayed steady on a tighter budget.",
          },
          {
            label: "Spend the same as before — figure it out later",
            emoji: "🛒",
            style: "risky",
            delta: { cash: -8, debt: 5, risk: 8, health: -5 },
            consequence:
              "You ran out of coins fast and had to borrow to keep up.",
          },
          {
            label: "Find tiny chores to earn a few extra coins",
            emoji: "🧹",
            style: "smart",
            delta: { cash: 4, mood: 2, opportunity: 4, health: 4, risk: -2 },
            consequence:
              "Resourceful! Every little bit of extra income closes the gap.",
          },
        ],
        educational:
          "When income drops, the fastest fixes are spending less and finding small ways to earn a bit more. Both at once works best.",
        realLife:
          "Even kids learn early: a flexible spending plan and tiny side gigs handle most short-term money squeezes.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Hours Got Cut",
        story:
          "Your part-time job just cut your hours by 40%. Your monthly income drops from $400 to $240. Phone, gas, and your subscriptions still cost the same.",
        choices: [
          {
            label: "Trim subscriptions and discretionary spending immediately, keep the emergency fund untouched",
            emoji: "✂️",
            style: "smart",
            delta: { savings: 3, cash: -2, health: 6, mood: -3, risk: -4 },
            consequence:
              "Quick reaction. Fixed costs adjusted before they ate your buffer.",
          },
          {
            label: "Pick up a second part-time gig or freelance side hustle",
            emoji: "💪",
            style: "smart",
            delta: { cash: 6, opportunity: 6, mood: -2, health: 3, risk: -3 },
            consequence:
              "You replaced lost hours with new income. Tiring, but secure.",
          },
          {
            label: "Lean on a credit card to keep your lifestyle the same",
            emoji: "💳",
            style: "risky",
            delta: { debt: 12, risk: 10, health: -5, mood: 1 },
            consequence:
              "Lifestyle preserved — debt that compounds at 20%+ is now your problem.",
          },
          {
            label: "Drain the emergency fund first to avoid 'feeling' the cut",
            emoji: "🪙",
            style: "risky",
            delta: { savings: -10, cash: 4, risk: 6, health: -3 },
            consequence:
              "You burned the cushion that was meant for a real emergency.",
          },
        ],
        educational:
          "An income shock has two levers: reduce expenses NOW and grow income SOON. Borrowing to maintain lifestyle is the move that turns a temporary hit into a multi-year debt problem.",
        realLife:
          "Most teens experiencing job-hour cuts who only borrow end up in debt for years; those who trim AND find replacement income recover within months.",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Apply",
        difficulty: "Advanced",
        title: "Layoff at 22",
        story:
          "You just got laid off from your first full-time job. Severance covers 1 month. You have $3,800 in an emergency fund and $9,200 in long-term investments. Rent is $1,400/mo.",
        choices: [
          {
            label: "Cut to bare-bones spending, file unemployment, run an aggressive job search — fund cash from savings, NOT investments",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: -8, cash: 3, opportunity: 6, health: 7, risk: -4, mood: -2 },
            consequence:
              "Textbook response. Long-term investments stayed untouched and your runway extended.",
          },
          {
            label: "Sell long-term investments to keep your lifestyle exactly the same",
            emoji: "💸",
            style: "risky",
            delta: { investment: -14, cash: 6, opportunity: -5, risk: 6, health: -2 },
            consequence:
              "You crystallized losses AND lost compounding. The lifestyle wasn't worth the price.",
          },
          {
            label: "Live entirely on credit cards while you search — sort it out later",
            emoji: "💳",
            style: "risky",
            delta: { debt: 14, risk: 12, health: -7, mood: 1 },
            consequence:
              "Compounding 20%+ APR on rent and groceries digs a hole faster than the next job fills it.",
          },
          {
            label: "Ignore the search, take a long break, hope something appears",
            emoji: "😴",
            style: "risky",
            delta: { opportunity: -10, savings: -4, risk: 8, health: -5 },
            consequence:
              "Gaps grow. The longer you wait, the harder the next offer is to land.",
          },
        ],
        educational:
          "The right response to job loss is sequence: emergency fund first, unemployment benefits, expense triage, aggressive search. Selling long-term investments or relying on high-APR debt converts a recoverable shock into a years-long setback.",
        realLife:
          "Career studies show that within 6 months, those who keep investments untouched, slash discretionary spend, and run a structured job search recover faster financially AND emotionally.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 7. Tax Day Surprise (personal) ───────────────────────────────────────
  {
    id: "ec-tax-day",
    category: "personal",
    turnType: "personal",
    baseConcept: "Taxes and take-home pay",
    icon: "🧾",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Apply",
        difficulty: "Easy",
        title: "Royal Tax Day",
        story:
          "Your kingdom owes coins to the bigger kingdom for shared roads and schools. Some of your coins have to go.",
        choices: [
          {
            label: "Pay the tax on time and keep records",
            emoji: "📜",
            style: "smart",
            delta: { cash: -6, savings: -2, health: 5, risk: -4 },
            consequence:
              "Boring but smart. No fines, no stress, kingdom in good standing.",
          },
          {
            label: "Hide some coins under the throne and pretend they don't exist",
            emoji: "🙊",
            style: "risky",
            delta: { cash: 4, debt: 8, risk: 12, health: -7 },
            consequence:
              "You got caught. Now you owe the original tax PLUS a fine.",
          },
          {
            label: "Save a little each month so tax day isn't a shock next year",
            emoji: "🐷",
            style: "smart",
            delta: { savings: 5, cash: -3, health: 6, risk: -4 },
            consequence:
              "Plan-ahead win. Next year you're ready before the bill arrives.",
          },
        ],
        educational:
          "Taxes pay for shared things like roads and parks. Saving a little ahead means tax day isn't a stressful surprise.",
        realLife:
          "Even kids who get small allowances or earnings can learn that 'set some aside for taxes' is a real, lifelong habit.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "First Paycheck Shock",
        story:
          "Your first real paycheck arrives. You expected $400 (40 hours × $10/hr) but the deposit is $328. Where did $72 go — and what should you do?",
        choices: [
          {
            label: "Read the pay stub: federal/state tax + FICA. Plan future budgets on the NET, not gross",
            emoji: "📊",
            style: "smart",
            delta: { health: 7, opportunity: 5, savings: 3, risk: -4 },
            consequence:
              "You learned the most important paycheck lesson before it cost you.",
          },
          {
            label: "Spend like it WAS $400 — tax money will appear somehow",
            emoji: "🛒",
            style: "risky",
            delta: { cash: -6, debt: 6, risk: 8, health: -4 },
            consequence:
              "Gross-vs-net confusion. You overspent and went into debt for the difference.",
          },
          {
            label: "Get scared, cash out, never use direct deposit again",
            emoji: "🙈",
            style: "risky",
            delta: { savings: -3, cash: 2, opportunity: -5, risk: 4 },
            consequence:
              "Avoiding the system makes tracking and saving even harder.",
          },
          {
            label: "Adjust withholding (W-4) if appropriate AND budget on net pay",
            emoji: "📝",
            style: "smart",
            delta: { health: 6, savings: 4, opportunity: 4, risk: -3 },
            consequence:
              "Pro move. You optimized BOTH cash flow and your annual refund.",
          },
        ],
        educational:
          "Take-home pay is always less than gross pay. Federal income tax, state tax, and FICA (Social Security + Medicare) come out automatically. Budget on what hits your bank, not on what's printed on the offer.",
        realLife:
          "The #1 first-paycheck mistake is treating gross pay like spending money. Adults call this 'lifestyle creep on phantom income.'",
        xpReward: 30,
        coinReward: 22,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Apply",
        difficulty: "Advanced",
        title: "Freelancer Tax Bill",
        story:
          "You earned $18,000 this year freelancing on top of your part-time W-2. You haven't paid quarterly estimated taxes. April rolls around and you owe $3,400 — plus an underpayment penalty.",
        choices: [
          {
            label: "Pay the bill from emergency fund, set up quarterly estimateds, open a 'tax bucket' savings account for ~25-30% of each freelance payment",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: -8, cash: -3, health: 7, opportunity: 5, risk: -5 },
            consequence:
              "Painful but correct. You won't get blindsided again.",
          },
          {
            label: "Put the bill on a credit card at 22% APR",
            emoji: "💳",
            style: "risky",
            delta: { debt: 14, risk: 11, health: -6 },
            consequence:
              "Now you owe taxes AND high-interest credit card debt. Compounding the problem.",
          },
          {
            label: "Use an IRS payment plan, then fix your withholding/quarterlies for next year",
            emoji: "🤝",
            style: "smart",
            delta: { debt: 6, cash: 2, health: 5, opportunity: 4, risk: -2 },
            consequence:
              "Reasonable trade. IRS interest is lower than credit cards, and the future fix prevents repeats.",
          },
          {
            label: "Stop freelancing entirely — taxes are too complicated",
            emoji: "🚪",
            style: "safe",
            delta: { opportunity: -8, business: -6, mood: -3 },
            consequence:
              "Throwing away your highest-paying income because of a learnable system is overkill.",
          },
        ],
        educational:
          "Self-employment income has no automatic withholding. The IRS expects quarterly estimated payments; missing them triggers an underpayment penalty. Best practice: route 25-30% of each freelance deposit into a separate tax-only account immediately, file quarterlies, and reconcile annually.",
        realLife:
          "First-year freelancers are blindsided by their tax bill more often than any other group. The fix isn't 'earn less' — it's a tax bucket and quarterlies.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 8. Subscription Trap (personal) ──────────────────────────────────────
  {
    id: "ec-subscription-trap",
    category: "personal",
    turnType: "personal",
    baseConcept: "Subscription creep",
    icon: "🔁",
    vibe: "neutral",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Evaluate",
        difficulty: "Easy",
        title: "Game Pass Stack",
        story:
          "You signed up for 4 game passes when each was 'just a few coins/month.' Now they add up, and you only really play one of them.",
        choices: [
          {
            label: "Cancel the ones you don't use anymore",
            emoji: "✂️",
            style: "smart",
            delta: { cash: 4, savings: 4, health: 5, mood: -1, risk: -3 },
            consequence:
              "Smart cleanup. Coins back in the kingdom for what matters.",
          },
          {
            label: "Keep them all just in case you might want them later",
            emoji: "🤷",
            style: "risky",
            delta: { cash: -8, savings: -3, mood: 1, risk: 5 },
            consequence:
              "Coins keep leaking out for things you don't use.",
          },
          {
            label: "Add MORE passes since 'each is small'",
            emoji: "🛒",
            style: "risky",
            delta: { cash: -10, debt: 5, mood: 2, risk: 8, health: -4 },
            consequence:
              "Tiny costs added up to a big bite. Treasury is hurting.",
          },
        ],
        educational:
          "Subscriptions feel small one at a time but ADD UP. Checking what you actually use and cancelling the rest is a quick win.",
        realLife:
          "Most families find at least one subscription they forgot they had — cancelling it is easy money back.",
        xpReward: 18,
        coinReward: 14,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Evaluate",
        difficulty: "Medium",
        title: "The $107 Monthly Bleed",
        story:
          "You audit your bank app: Spotify ($11), Netflix ($16), Disney+ ($14), Hulu ($8), YouTube Premium ($14), 2 game subs ($20), a fitness app ($10), and an AI assistant ($14). That's $107/mo — $1,284/yr — and you actively use 3 of them.",
        choices: [
          {
            label: "Cancel the 5 you don't use, keep the 3 you love — redirect savings to investing or your goal fund",
            emoji: "🎯",
            style: "smart",
            delta: { cash: 6, savings: 8, investment: 3, opportunity: 4, health: 6, risk: -4 },
            consequence:
              "Major win. ~$700/yr freed up for things you actually care about.",
          },
          {
            label: "Keep all of them — 'they're each pretty cheap'",
            emoji: "🤷",
            style: "risky",
            delta: { cash: -8, savings: -5, mood: 1, risk: 6, health: -3 },
            consequence:
              "$1,284/yr quietly leaving your account. That's a real vacation gone.",
          },
          {
            label: "Switch to free/ad-supported tiers where possible",
            emoji: "📺",
            style: "balanced",
            delta: { cash: 4, savings: 4, mood: -1, health: 4, risk: -2 },
            consequence:
              "Solid compromise. You still enjoy stuff while plugging the leak.",
          },
          {
            label: "Add a 'subscription manager' subscription to track them all",
            emoji: "🌀",
            style: "risky",
            delta: { cash: -3, mood: 1, risk: 3 },
            consequence:
              "Adding spending to fix overspending is a classic trap.",
          },
        ],
        educational:
          "Subscription creep is one of the biggest invisible budget leaks. A 10-minute audit each year typically frees up hundreds of dollars without changing your life. Recurring small charges are how budgets quietly die.",
        realLife:
          "The average US household carries 12+ subscriptions and forgets about a third of them. A single annual audit is the highest ROI 'investment' most people never make.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Lifestyle Subscription Audit",
        story:
          "You're 21 and your subscriptions total $190/mo: streaming, software, food delivery memberships, AI tools, fitness apps, premium social. That's $2,280/yr — about 12 hours of work per month at your wage.",
        choices: [
          {
            label: "Audit by 'use × value', cut to the 3-4 that pay back, automate redirect of savings into Roth IRA",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: 8, investment: 6, opportunity: 6, cash: 3, health: 7, risk: -4 },
            consequence:
              "Best outcome. The same dollars went from leaking out to compounding for decades.",
          },
          {
            label: "Cancel everything and feel deprived for 3 weeks, then resubscribe to most of them",
            emoji: "🔁",
            style: "risky",
            delta: { cash: -2, mood: -3, savings: -2, opportunity: -2 },
            consequence:
              "All-or-nothing rarely sticks. Cancel-and-resubscribe is the most common failure pattern.",
          },
          {
            label: "Replace consumer subs with productivity/learning subs (courses, dev tools) that grow earning power",
            emoji: "🎓",
            style: "smart",
            delta: { opportunity: 8, business: 5, cash: -2, health: 5, risk: -2 },
            consequence:
              "Investment in your skill stack. The returns can dwarf the savings.",
          },
          {
            label: "Ignore the audit — '$190/mo is fine, I earn more than that'",
            emoji: "🙈",
            style: "risky",
            delta: { savings: -6, opportunity: -5, risk: 5, health: -3 },
            consequence:
              "Compounded over 40 years at 8%, $2,280/yr is roughly $600K of foregone wealth.",
          },
        ],
        educational:
          "Subscription auditing is one of the highest-leverage personal-finance moves. Use × value beats price as the cancellation criterion. Redirecting recurring leaks into a tax-advantaged account converts lifestyle drag into long-term wealth.",
        realLife:
          "Studies show $200-300/mo of unused subscriptions is typical for 20-somethings. Reinvested into a Roth at 8% real return, that's hundreds of thousands of dollars by 65.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 9. Depreciation Drive (personal) ─────────────────────────────────────
  {
    id: "ec-depreciation-drive",
    category: "personal",
    turnType: "personal",
    baseConcept: "Depreciation and big purchases",
    icon: "🚗",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Evaluate",
        difficulty: "Easy",
        title: "New Toy vs Used Toy",
        story:
          "Your friend bought a brand-new toy for $40 last month. Today, the SAME toy is selling used for $20. Did the toy 'lose money'?",
        choices: [
          {
            label: "Yes — most things lose value once they're not new anymore",
            emoji: "📉",
            style: "smart",
            delta: { savings: 4, cash: -1, health: 5, risk: -3 },
            consequence:
              "You learned the secret early: new things drop in value fast.",
          },
          {
            label: "No — toys always cost the same forever",
            emoji: "🤷",
            style: "risky",
            delta: { cash: -3, mood: 1, risk: 4, health: -2 },
            consequence:
              "Misunderstanding this leads to overpaying for new stuff later.",
          },
          {
            label: "Maybe — but I'd rather buy slightly used and save half",
            emoji: "🛒",
            style: "smart",
            delta: { cash: 4, savings: 4, mood: 2, health: 4, risk: -3 },
            consequence:
              "Smart shopper move. Same fun, half the coins.",
          },
        ],
        educational:
          "Lots of things lose value the moment you take them home. Buying gently used can save big coins for the same fun.",
        realLife:
          "Cars, phones, and game consoles all drop in price quickly. Buying a year used often saves a lot for almost the same thing.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Evaluate",
        difficulty: "Medium",
        title: "First Car Decision",
        story:
          "You saved up to buy your first car. Two options: a brand-new $24,000 sedan (loses ~20% the moment you drive off the lot) OR a 3-year-old version of the same car for $14,500 with low miles.",
        choices: [
          {
            label: "Buy the 3-year-old car — same car, ~40% cheaper, depreciation already absorbed by the previous owner",
            emoji: "🛞",
            style: "smart",
            delta: { cash: -6, savings: 6, opportunity: 5, health: 6, risk: -4 },
            consequence:
              "Excellent move. $9,500 saved is a year of college, an emergency fund, or 12 years of compounding head start.",
          },
          {
            label: "Buy the new car — 'I deserve it' and the warranty is nice",
            emoji: "🚙",
            style: "risky",
            delta: { cash: -10, debt: 8, savings: -4, risk: 7, mood: 4, health: -3 },
            consequence:
              "You traded ~$5,000 of immediate value for that 'new' smell. Long monthly payments.",
          },
          {
            label: "Lease the new car so payments feel small",
            emoji: "🔁",
            style: "risky",
            delta: { cash: -4, debt: 6, opportunity: -4, risk: 5 },
            consequence:
              "You'll pay forever and own nothing. Leasing is almost always the worst long-run option.",
          },
          {
            label: "Buy a much older $5,000 car and bank the rest for emergencies",
            emoji: "🛠️",
            style: "balanced",
            delta: { cash: 2, savings: 8, opportunity: 4, mood: -1, health: 5, risk: -2 },
            consequence:
              "Hardcore frugal. Repair risk is real, but the cash cushion is meaningful.",
          },
        ],
        educational:
          "Cars depreciate fastest in their first 1-3 years. Buying a slightly used car is one of the most reliable big-purchase wins available. New-car buyers fund the previous owner's depreciation by accident.",
        realLife:
          "Personal finance studies consistently show that buying 2-4 year old reliable cars and driving them 8-10 years is the single highest-impact transportation decision for building wealth.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "$60K Truck on a $55K Salary",
        story:
          "You just landed a $55K/yr job. A coworker is selling a 2-year-old used truck for $32K. The dealer offers you a brand-new version for $58K with $0 down, 6.9% APR, 84-month loan. Take-home pay is ~$3,400/mo.",
        choices: [
          {
            label: "Buy the used truck (or a cheaper used vehicle) — keep total transportation cost under ~10-15% of take-home",
            emoji: "🛡️",
            style: "smart",
            delta: { cash: -6, savings: 4, investment: 4, opportunity: 6, health: 8, risk: -5 },
            consequence:
              "Textbook. Transportation under control means rent, savings, AND investing all fit comfortably.",
          },
          {
            label: "Take the new truck — '$0 down, the payment fits' (~$870/mo for 7 years, $73K total cost)",
            emoji: "🚚",
            style: "risky",
            delta: { debt: 16, cash: -8, savings: -8, investment: -4, risk: 12, mood: 4, health: -6 },
            consequence:
              "You just locked in 25% of take-home for 7 years. Wealth-building paused. Negative equity for years.",
          },
          {
            label: "Lease the new truck — lower monthly payment, swap every 3 years",
            emoji: "🔁",
            style: "risky",
            delta: { cash: -5, debt: 8, opportunity: -6, savings: -3, risk: 6 },
            consequence:
              "Permanent payment, no equity, mileage limits. The slowest possible path to building wealth.",
          },
          {
            label: "Skip the truck, keep your old reliable car, invest the difference",
            emoji: "📈",
            style: "smart",
            delta: { savings: 8, investment: 8, opportunity: 8, cash: 3, health: 6, risk: -4, mood: -2 },
            consequence:
              "Aggressive but powerful. The difference compounded for decades is life-changing money.",
          },
        ],
        educational:
          "Vehicles are depreciating consumption goods, not investments. The 'payment fits' framing ignores total cost, opportunity cost, and 7 years of inflexibility. Anchoring transportation to ~10-15% of take-home and buying used preserves cash flow for investing — the actual lever for long-term wealth.",
        realLife:
          "Auto-loan delinquency studies show new-vehicle buyers in their early 20s are the most likely to default and the slowest to build net worth. Used + paid-off > new + financed for almost any income level.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 10. Supplier Squeeze (business) ──────────────────────────────────────
  {
    id: "ec-supplier-squeeze",
    category: "business",
    turnType: "business",
    baseConcept: "Supplier cost shock",
    icon: "📦",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Analyze",
        difficulty: "Easy",
        title: "Lemons Got Expensive",
        story:
          "Your lemonade stand depends on lemons. Suddenly the store doubles the price of lemons. Each cup now costs WAY more to make.",
        choices: [
          {
            label: "Charge a little more per cup AND look for a cheaper lemon source",
            emoji: "🔍",
            style: "smart",
            delta: { business: 6, opportunity: 5, cash: 2, health: 5, risk: -3 },
            consequence:
              "Two-pronged fix. Profit holds and you have a backup supplier.",
          },
          {
            label: "Keep your old price even though every cup loses you coins",
            emoji: "🤷",
            style: "risky",
            delta: { cash: -8, business: -6, mood: 2, risk: 6, health: -4 },
            consequence:
              "Customers love it but every cup hurts your treasury.",
          },
          {
            label: "Use cheaper fake lemon flavor — same price, much grosser",
            emoji: "🤢",
            style: "risky",
            delta: { cash: 3, business: -5, mood: -6, risk: 5, opportunity: -4 },
            consequence:
              "Customers noticed and stopped coming back.",
          },
        ],
        educational:
          "When the things you use to make your product cost more, you usually need to charge a bit more AND look for new suppliers. Sneaky shortcuts can lose customers fast.",
        realLife:
          "Real businesses face this all the time — the smart ones tell customers honestly and adjust the price.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Analyze",
        difficulty: "Medium",
        title: "Print-on-Demand Cost Hike",
        story:
          "Your t-shirt print-on-demand supplier just raised wholesale prices 25%. Your selling price was $25 with $10 cost ($15 margin). Now cost is $12.50 — margin is $12.50 per shirt.",
        choices: [
          {
            label: "Get quotes from 2-3 alternative suppliers AND raise your price modestly",
            emoji: "📊",
            style: "smart",
            delta: { business: 7, opportunity: 6, cash: 3, health: 5, risk: -4 },
            consequence:
              "You restored margin AND created supplier competition for the future.",
          },
          {
            label: "Eat the entire cost hike yourself — never raise prices",
            emoji: "🤐",
            style: "safe",
            delta: { cash: -4, business: -5, mood: 1, opportunity: -3 },
            consequence:
              "Margin compressed, growth slowed, you're working harder for less.",
          },
          {
            label: "Slash your price 30% to drive volume and 'make it up'",
            emoji: "🔻",
            style: "risky",
            delta: { cash: -8, business: -6, risk: 8, mood: 2 },
            consequence:
              "Lower price + higher cost = you sold more and lost more.",
          },
          {
            label: "Lock in 6 months of inventory at the old price using a credit card",
            emoji: "💳",
            style: "risky",
            delta: { debt: 12, business: 4, risk: 10, cash: -6 },
            consequence:
              "If demand drops, you're stuck with debt-financed inventory you can't move.",
          },
        ],
        educational:
          "When supplier costs jump, the durable response is multi-supplier sourcing PLUS measured price increases. Eating costs silently destroys margin; cutting price during a cost shock destroys it twice.",
        realLife:
          "Small online sellers who survived 2021-2023 supply shocks were almost always the ones who diversified suppliers AND communicated price changes openly to customers.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Single-Source Risk Realized",
        story:
          "Your D2C brand sources 80% of its key component from one factory overseas. New tariffs and shipping disruptions push that input's landed cost up 35% and lead times from 30 to 90 days. Margins were 28%; new math gives 9%. Cash runway is ~5 months.",
        choices: [
          {
            label: "Multi-source urgently (qualify 2 alternates, regional supplier as a hedge), raise prices 8-12%, slow non-essential spend",
            emoji: "🛡️",
            style: "smart",
            delta: { business: 9, opportunity: 8, cash: 2, health: 7, risk: -6 },
            consequence:
              "Sophisticated playbook. Margin partially recovered, structural risk reduced.",
          },
          {
            label: "Hold prices, hope the disruption is temporary, burn cash to maintain volume",
            emoji: "🤞",
            style: "risky",
            delta: { cash: -10, business: -6, savings: -6, risk: 12, health: -7 },
            consequence:
              "Hope is not a procurement strategy. Runway shrinks fast.",
          },
          {
            label: "Pass the entire 35% increase straight to customers immediately",
            emoji: "📈",
            style: "risky",
            delta: { business: -4, cash: 2, mood: -4, opportunity: -5, risk: 6 },
            consequence:
              "Demand cratered. Customers see one big jump as a brand betrayal, not a cost story.",
          },
          {
            label: "Take on a high-rate line of credit to keep buying inventory at any cost",
            emoji: "💳",
            style: "risky",
            delta: { debt: 14, risk: 14, business: 3, cash: 4, health: -5 },
            consequence:
              "Treating a structural problem with leverage. Magnifies the eventual blow.",
          },
        ],
        educational:
          "Single-supplier concentration is a dormant risk that surfaces under macro shocks. The evidence-based response is supplier diversification + measured price increases + temporary cost discipline. Debt-financed inventory hoarding and silent margin destruction are the two most common ways businesses don't survive a supplier shock.",
        realLife:
          "Across 2020-2023 supply shocks, businesses that proactively built second/third sources fared dramatically better than those that 'optimized' for one cheap supplier.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 11. Layoff Wave (business) ───────────────────────────────────────────
  {
    id: "ec-layoff-wave",
    category: "recession",
    turnType: "business",
    baseConcept: "Industry layoffs and career resilience",
    icon: "📉",
    vibe: "storm",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Analyze",
        difficulty: "Easy",
        title: "Family Friend Lost Their Job",
        story:
          "A family friend lost their job because their company is shrinking. Lots of people in their field got let go.",
        choices: [
          {
            label: "Save more in your kingdom in case something similar happens",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: 8, cash: -3, health: 7, risk: -5 },
            consequence:
              "Wise reaction. Your kingdom is more prepared for surprises.",
          },
          {
            label: "Spend more — 'this won't happen to my family'",
            emoji: "🛒",
            style: "risky",
            delta: { cash: -8, savings: -4, risk: 8, mood: 2, health: -3 },
            consequence:
              "Confidence isn't a plan. The kingdom is now more fragile.",
          },
          {
            label: "Learn a new skill so you'd have options later",
            emoji: "🧠",
            style: "smart",
            delta: { opportunity: 6, business: 4, mood: 2, health: 4, risk: -3 },
            consequence:
              "Excellent. Skills are the safest savings of all.",
          },
        ],
        educational:
          "When jobs disappear in one area, having savings AND skills makes any family more resilient.",
        realLife:
          "Even kids notice when adults are stressed about work. Saving early and learning new things teaches lifelong adaptability.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Analyze",
        difficulty: "Medium",
        title: "Tech Layoffs in the News",
        story:
          "Big tech companies announce another wave of layoffs. You were planning to study computer science. Friends are saying 'the field is dead.' Your parent's friend just got let go.",
        choices: [
          {
            label: "Stay the course AND build durable skills (math, communication, project portfolio) — fields go through cycles",
            emoji: "🧠",
            style: "smart",
            delta: { opportunity: 8, business: 5, health: 6, risk: -4 },
            consequence:
              "Long view wins. Cycles always come back; durable skills always pay.",
          },
          {
            label: "Switch to a totally different major you don't enjoy because it 'feels safer'",
            emoji: "🚪",
            style: "risky",
            delta: { opportunity: -5, mood: -4, health: -3, risk: 4 },
            consequence:
              "Career-by-fear is rarely durable. By the time you graduate, the cycle has often turned.",
          },
          {
            label: "Diversify: keep CS, add a complementary skill (data, design, business)",
            emoji: "🔀",
            style: "smart",
            delta: { opportunity: 7, business: 5, cash: -1, health: 5, risk: -3 },
            consequence:
              "Hybrid skill stacks are the most resilient profiles in any downturn.",
          },
          {
            label: "Stop preparing — 'AI will do everything anyway'",
            emoji: "🙈",
            style: "risky",
            delta: { opportunity: -10, business: -5, risk: 8, mood: -2, health: -3 },
            consequence:
              "Even AI tools reward those who can frame problems and ship work. Disengaging is the worst move.",
          },
        ],
        educational:
          "Industry layoffs often look catastrophic mid-cycle but recover. The most resilient profiles are those who pair domain skill with adjacent abilities (writing, design, data, business sense). Headlines aren't a career strategy.",
        realLife:
          "Across past tech downturns (dot-com, 2008, 2022-2023), most laid-off engineers re-employed within 6-12 months, often at higher quality jobs. People who quit the field entirely usually regretted it later.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Layoff Risk in Your Field",
        story:
          "You're 21, in your second year at a Series-B startup. The CEO sends a 'tough quarter' email and announces a hiring freeze. Industry-wide, your role-type is seeing 15% headcount cuts.",
        choices: [
          {
            label: "Quietly build a 6-month emergency fund, refresh resume, network actively, and be visible on shipping high-impact work",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: 10, opportunity: 9, business: 4, health: 7, risk: -5 },
            consequence:
              "Best position. Whether you're cut or kept, you have leverage and runway.",
          },
          {
            label: "Stay heads-down and just 'work harder' — visibility is for politicians",
            emoji: "🐢",
            style: "risky",
            delta: { mood: -2, opportunity: -5, risk: 7, health: -4 },
            consequence:
              "Layoff decisions often track perceived impact, not raw hours. Invisible work loses.",
          },
          {
            label: "Quit immediately to 'control the narrative' and look for a new role with no buffer",
            emoji: "🚪",
            style: "risky",
            delta: { savings: -6, cash: -4, opportunity: -4, risk: 8, mood: 1 },
            consequence:
              "Job-search timing matters. Quitting without runway during industry layoffs hurts negotiating power.",
          },
          {
            label: "Upgrade skills (1 high-impact course or certification) AND interview discreetly — keep optionality open",
            emoji: "🎓",
            style: "smart",
            delta: { opportunity: 8, business: 4, cash: -2, health: 5, risk: -3 },
            consequence:
              "Optionality is the most underrated career asset in a downturn.",
          },
        ],
        educational:
          "Career resilience during sector layoffs is built from four levers: cash runway (emergency fund), visibility on real work, active network, and skill optionality. The worst response is silent passivity; the second-worst is panic-quitting without a buffer.",
        realLife:
          "Studies of 2022-2023 tech layoffs show that engineers and PMs who maintained networks and emergency funds re-employed in roughly 3 months on average; those who didn't averaged 6-9 months and often took pay cuts.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 12. Scam Alert (world) ───────────────────────────────────────────────
  {
    id: "ec-scam-alert",
    category: "tech",
    turnType: "world",
    baseConcept: "Scam recognition and digital safety",
    icon: "🛑",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Analyze",
        difficulty: "Easy",
        title: "Free V-Bucks DM",
        story:
          "A stranger DMs you: 'Click this link for FREE in-game money — limited time!' It looks like the real game but the URL is misspelled.",
        choices: [
          {
            label: "Don't click — tell a parent and block the sender",
            emoji: "🛡️",
            style: "smart",
            delta: { health: 8, savings: 4, risk: -8, mood: 2 },
            consequence:
              "You avoided a trap. Real games never send free currency by stranger DMs.",
          },
          {
            label: "Click the link and put in your account info to see what happens",
            emoji: "⚠️",
            style: "risky",
            delta: { cash: -8, savings: -8, risk: 14, mood: -6, health: -7 },
            consequence:
              "Your account got stolen. Months of progress and skins gone.",
          },
          {
            label: "Send the link to friends — 'they'll want it too!'",
            emoji: "📲",
            style: "risky",
            delta: { mood: -4, risk: 8, health: -3 },
            consequence:
              "Now your friends are at risk too. The scammer wins more.",
          },
        ],
        educational:
          "Real companies never DM you free stuff out of nowhere. Misspelled links, urgency, and 'limited time' are scam warning signs.",
        realLife:
          "Kids are top targets for game-account scams. Asking an adult before clicking is the single best habit you can build.",
        xpReward: 18,
        coinReward: 14,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Analyze",
        difficulty: "Medium",
        title: "The Crypto 'Mentor' DM",
        story:
          "A polished Instagram account with 'crypto coach' in the bio messages you: 'I made $42,000 last month and want to teach 5 students free. DM me ✅.' Their feed is screenshots of luxury cars and trading apps.",
        choices: [
          {
            label: "Don't engage — every classic scam signal is here (unsolicited, unrealistic returns, lifestyle bait, urgency)",
            emoji: "🛑",
            style: "smart",
            delta: { savings: 6, opportunity: 4, health: 7, risk: -8 },
            consequence:
              "Recognized. You saved yourself from the $$$ 'verification deposit' that comes 3 messages in.",
          },
          {
            label: "Reply and 'just hear them out' — could be legit",
            emoji: "🤔",
            style: "risky",
            delta: { mood: -2, risk: 5, health: -2 },
            consequence:
              "First message is the bait. Once you engage, social pressure ramps up.",
          },
          {
            label: "Send the 'small verification deposit' they asked for ($150) to 'unlock the program'",
            emoji: "💸",
            style: "risky",
            delta: { cash: -8, savings: -8, debt: 4, risk: 14, mood: -8, health: -8 },
            consequence:
              "The classic advance-fee scam. The money is gone, the 'mentor' blocks you.",
          },
          {
            label: "Block, report the account, and warn one friend who follows them",
            emoji: "🚨",
            style: "smart",
            delta: { health: 6, opportunity: 4, mood: 3, risk: -5 },
            consequence:
              "Best response. Reporting helps the platform shut these down faster.",
          },
        ],
        educational:
          "Scam patterns are remarkably consistent: unsolicited contact + screenshots of wealth + 'limited spots' + small upfront 'verification' fee. Real mentors and real opportunities almost never start with a stranger DM and a payment request.",
        realLife:
          "Teen crypto and trading scams cost victims thousands per case on average. The $150 'verification' is the foot in the door for much larger asks.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Deepfake CEO Wire Request",
        story:
          "You're a junior at a small startup. You get a Slack DM that looks like the CEO: 'Need a favor — wire $4,800 to this vendor today, I'm in a meeting and can't talk. Confidential, don't loop in finance.' The profile photo and tone seem right.",
        choices: [
          {
            label: "Pause, verify out-of-band (call the CEO's known phone, ask in a public channel) — every flag here is a known scam pattern",
            emoji: "🛡️",
            style: "smart",
            delta: { health: 9, opportunity: 6, risk: -7, business: 4 },
            consequence:
              "Best response. CEO impersonation is one of the most common B2B scams now — verification stops it cold.",
          },
          {
            label: "Wire it — the CEO asked, secrecy is part of the favor, you don't want to look uncooperative",
            emoji: "💸",
            style: "risky",
            delta: { cash: -12, business: -8, debt: 4, risk: 14, mood: -7, health: -8 },
            consequence:
              "Classic Business Email Compromise outcome. Money gone, hard to recover, and your role is at risk.",
          },
          {
            label: "Forward the message to security/finance and quietly let the CEO know in person",
            emoji: "🚨",
            style: "smart",
            delta: { health: 8, opportunity: 7, business: 4, risk: -5, mood: 3 },
            consequence:
              "Textbook. You protected the company AND demonstrated judgment.",
          },
          {
            label: "Reply to the DM asking for written confirmation — surely a scammer wouldn't reply",
            emoji: "💬",
            style: "risky",
            delta: { risk: 8, health: -3, mood: -2 },
            consequence:
              "They'll absolutely reply, with more polished social pressure. Verification must happen on a different channel.",
          },
        ],
        educational:
          "Modern impersonation scams (deepfake voice, lookalike profiles, urgent + confidential framing) are the leading cause of corporate fraud loss. The single most reliable defense is out-of-band verification: ALWAYS confirm via a known phone number or in-person, never via the same channel the request arrived on.",
        realLife:
          "Business Email Compromise (BEC) caused billions in losses last year. Junior employees are deliberately targeted because they're least likely to push back on a 'CEO ask.'",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 13. Rent Hike Wave (world) ───────────────────────────────────────────
  {
    id: "ec-rent-hike",
    category: "geopolitical",
    turnType: "world",
    baseConcept: "Rent hike and housing decisions",
    icon: "🏠",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Evaluate",
        difficulty: "Easy",
        title: "Castle Rent Goes Up",
        story:
          "The kingdom that owns your castle just raised the monthly rent. Your family pays more for the same castle now.",
        choices: [
          {
            label: "Help the family by saving more and not asking for extras for a while",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: 5, cash: -2, health: 6, mood: -2, risk: -3 },
            consequence:
              "Caring move. The whole kingdom feels less stressed.",
          },
          {
            label: "Ask for MORE allowance because everything costs more",
            emoji: "🪙",
            style: "risky",
            delta: { cash: 3, mood: 1, risk: 4, health: -2 },
            consequence:
              "Adds pressure when the kingdom is already stretched.",
          },
          {
            label: "Suggest looking for a smaller, cheaper castle when the lease ends",
            emoji: "🛖",
            style: "smart",
            delta: { savings: 6, cash: -1, health: 5, opportunity: 4, mood: -2, risk: -3 },
            consequence:
              "Big-picture thinking. Rightsizing is a powerful, normal grown-up move.",
          },
        ],
        educational:
          "Housing is usually the biggest family bill. When it goes up, families adjust by saving more, spending less, or finding a cheaper place.",
        realLife:
          "Most families face rent or mortgage increases over time. Knowing it's normal — and that families can adjust — is calming.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Evaluate",
        difficulty: "Medium",
        title: "Apartment Renewal Surprise",
        story:
          "You're 17, helping your single parent budget. The renewal letter just came: rent jumps from $1,500 to $1,800 (+20%). Their take-home pay didn't change.",
        choices: [
          {
            label: "Help research comparable apartments nearby AND negotiate with the current landlord (data wins)",
            emoji: "📊",
            style: "smart",
            delta: { savings: 5, opportunity: 6, cash: 3, health: 6, risk: -4 },
            consequence:
              "Many landlords cave when shown rent comps. Even a 5% knock-down is real money.",
          },
          {
            label: "Sign the renewal — 'moving is too much hassle'",
            emoji: "✍️",
            style: "safe",
            delta: { cash: -6, savings: -4, mood: 1, risk: 4 },
            consequence:
              "$300/mo more is $3,600/yr — the cost of a vacation, gone.",
          },
          {
            label: "Use credit cards to cover the $300 extra each month",
            emoji: "💳",
            style: "risky",
            delta: { debt: 14, risk: 12, health: -6 },
            consequence:
              "Financing rent on credit is one of the fastest paths to a debt spiral.",
          },
          {
            label: "Plan a move to a smaller place + look for a roommate / cheaper area",
            emoji: "📦",
            style: "balanced",
            delta: { savings: 8, cash: -3, opportunity: 5, mood: -3, health: 5, risk: -3 },
            consequence:
              "Painful short-term, structurally healthier. Housing costs back under control.",
          },
        ],
        educational:
          "Housing is usually 25-35% of household income — a single rent hike can blow up an entire budget. The strongest responses are negotiation (with rent comp data), rightsizing (smaller place / roommates), or relocation. Carrying the gap on credit is the worst long-term option.",
        realLife:
          "Tenants who walk into renewal conversations with comps often save 5-15%. Most landlords prefer a small concession to vacancy and turnover costs.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Stay, Move, or Buy?",
        story:
          "You're 22, employed in a high-rent city. Your $2,100 rent is jumping to $2,500. A condo in a cheaper neighborhood would cost $2,300/mo (mortgage + tax + HOA + maintenance). A roommate-shared apartment would be $1,400/mo.",
        choices: [
          {
            label: "Take the roommate option for 1-2 years to build a real down payment and emergency fund first",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: 12, opportunity: 6, cash: 2, mood: -3, health: 6, risk: -4 },
            consequence:
              "Boring + powerful. You created the down payment AND the runway to actually own a home well.",
          },
          {
            label: "Buy the condo immediately — 'stop wasting money on rent'",
            emoji: "🏠",
            style: "risky",
            delta: { debt: 14, savings: -10, cash: -8, risk: 10, mood: 4, health: -3 },
            consequence:
              "Buying without a real down payment, emergency fund, and stable horizon usually destroys wealth, not builds it.",
          },
          {
            label: "Sign the new $2,500 lease — same place, same life, just costs more",
            emoji: "✍️",
            style: "safe",
            delta: { cash: -6, savings: -5, mood: 1, opportunity: -3, risk: 4 },
            consequence:
              "$400/mo extra = $4,800/yr foregone savings/investing. Quietly expensive.",
          },
          {
            label: "Negotiate hard on the renewal using comps from nearby buildings",
            emoji: "📊",
            style: "smart",
            delta: { cash: 4, savings: 6, opportunity: 5, health: 5, risk: -3 },
            consequence:
              "Often gets you a 5-10% knockdown without changing your life. Highest ROI 30 minutes you'll spend.",
          },
        ],
        educational:
          "Housing decisions in your early 20s have outsized lifetime impact. 'Always buy' and 'always rent' are both wrong. The best decision depends on time horizon (>5 years to buy), down payment readiness (~20%), emergency fund stability, and total carrying cost vs renting. Rightsizing (roommate, cheaper area) almost always beats either extreme when you're still building.",
        realLife:
          "Studies repeatedly show that buying a home with <3 years horizon, no down payment, and no emergency fund destroys wealth faster than renting. The patient path almost always wins.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 14. Crypto FOMO Wave (investment) ────────────────────────────────────
  {
    id: "ec-crypto-fomo",
    category: "market",
    turnType: "investment",
    baseConcept: "Speculative bubbles and FOMO",
    icon: "🪙",
    vibe: "warning",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Evaluate",
        difficulty: "Easy",
        title: "Everyone Is Buying It",
        story:
          "All your friends say a new digital coin is going to make them rich. They keep showing screenshots of profits. You feel left out.",
        choices: [
          {
            label: "Don't put your savings in something just because friends are excited",
            emoji: "🛑",
            style: "smart",
            delta: { savings: 6, health: 6, risk: -6, mood: -2 },
            consequence:
              "Hard but smart. 'Everyone is doing it' is rarely a real reason.",
          },
          {
            label: "Empty your piggy bank and buy in to 'not miss out'",
            emoji: "🚀",
            style: "risky",
            delta: { savings: -10, investment: 4, risk: 12, mood: 4, health: -5 },
            consequence:
              "If it crashes, your real savings just vanished for fake-feeling 'profits.'",
          },
          {
            label: "Ask an adult before doing anything",
            emoji: "🧑",
            style: "smart",
            delta: { health: 7, opportunity: 4, risk: -5, mood: 2 },
            consequence:
              "Best move. A few minutes of conversation often beats months of regret.",
          },
        ],
        educational:
          "When 'everyone' suddenly wants the same thing, it usually means it's already expensive — and risky. Smart kids check with adults first.",
        realLife:
          "Many adults have lost real money to crypto trends. Asking and pausing is a superpower at any age.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Evaluate",
        difficulty: "Medium",
        title: "Memecoin Group Chat",
        story:
          "Your group chat is hyping a memecoin: 'It's already 5x in a week, getting in now is still early!' Your savings is $600. You worked for it.",
        choices: [
          {
            label: "If you must, set a 'fun money' cap (≤5% of savings) you're prepared to lose entirely",
            emoji: "🎲",
            style: "balanced",
            delta: { investment: 3, savings: -2, mood: 2, risk: 4, opportunity: 1 },
            consequence:
              "If you're going to play, treat it like an arcade ticket — small, capped, no second chances.",
          },
          {
            label: "Put $400+ in to 'go big' before it moons more",
            emoji: "🚀",
            style: "risky",
            delta: { investment: 6, savings: -10, risk: 14, mood: 5, health: -6 },
            consequence:
              "When it crashes 70% (memecoins almost always do), real savings vanish. Group chat goes silent.",
          },
          {
            label: "Stay out — your money is for goals, not casino bets",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: 8, health: 7, opportunity: 4, risk: -7, mood: -2 },
            consequence:
              "Boring + correct. Long-term wealth almost never comes from FOMO trades.",
          },
          {
            label: "Take out a buy-now-pay-later loan to 'leverage up'",
            emoji: "💳",
            style: "risky",
            delta: { debt: 14, savings: -3, risk: 16, health: -8, mood: 3 },
            consequence:
              "Borrowing for speculation on memecoins is the textbook recipe for catastrophic loss.",
          },
        ],
        educational:
          "Memecoins and viral assets are speculation, not investment. Their price is driven by attention, not fundamentals. The single most important rule: never speculate with money you can't afford to lose entirely. Borrowing to speculate is how teens turn $600 of savings into multi-year debt.",
        realLife:
          "Studies of past memecoin cycles consistently show that the majority of buyers lose money — even those who 'got in early' — because almost no one sells the top.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "Crypto Bull Run Mania",
        story:
          "Bitcoin and altcoins are setting new highs daily. Your friends are quitting their day jobs to trade full-time. You have a $9,000 emergency fund and $4,000 in long-term index funds. The 'just put 10% in' chorus is loud.",
        choices: [
          {
            label: "Cap speculative crypto at ≤5% of NET WORTH (not income), use only money you'd be okay losing entirely, never touch the emergency fund",
            emoji: "🛡️",
            style: "balanced",
            delta: { investment: 4, opportunity: 3, health: 5, risk: 3 },
            consequence:
              "Reasonable framework. Small, capped, isolated from core stability.",
          },
          {
            label: "Move emergency fund into crypto to 'really capture the upside'",
            emoji: "🚀",
            style: "risky",
            delta: { investment: 8, savings: -14, cash: -6, risk: 16, health: -8 },
            consequence:
              "Worst single move you can make. When the cycle turns, you're broke AND illiquid.",
          },
          {
            label: "Quit your job to day-trade like your friends",
            emoji: "💼",
            style: "risky",
            delta: { cash: -8, opportunity: -10, business: -6, risk: 14, mood: 3, health: -7 },
            consequence:
              "Almost no day traders beat index funds. Quitting income for speculation is double-tap risk.",
          },
          {
            label: "Stay the course on long-term diversified investing — most 'bull run' wealth is mid-cycle paper, not realized",
            emoji: "📊",
            style: "smart",
            delta: { investment: 6, savings: 4, opportunity: 5, health: 7, risk: -5 },
            consequence:
              "Boring outperforms exciting over decades. Discipline compounds; FOMO doesn't.",
          },
        ],
        educational:
          "Speculative bubbles are the most reliable wealth-destruction events for retail investors. The evidence-based framework: a hard cap as a percent of net worth, isolation from emergency fund and long-term retirement money, and a willingness to lose 100% of what's allocated. Quitting income to speculate is the highest-regret move in personal finance studies.",
        realLife:
          "Each crypto cycle creates new millionaires AND a much larger number of catastrophic losses, often disproportionately concentrated in young people who borrowed or used emergency funds. The discipline that wins long-term is exactly the discipline that feels boring at the top.",
        xpReward: 48,
        coinReward: 34,
      },
    },
  },

  // ── 15. Real Estate Cycle (investment) ───────────────────────────────────
  {
    id: "ec-real-estate-cycle",
    category: "market",
    turnType: "investment",
    baseConcept: "Real estate cycles and home as investment",
    icon: "🏘️",
    vibe: "neutral",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Evaluate",
        difficulty: "Easy",
        title: "Houses Cost More Some Years",
        story:
          "Your aunt and uncle just bought a house. Your parents say 'house prices go up some years and down some years.' Why?",
        choices: [
          {
            label: "More buyers than sellers makes prices go up. The opposite makes them go down.",
            emoji: "⚖️",
            style: "smart",
            delta: { health: 6, opportunity: 4, mood: 2, risk: -3 },
            consequence:
              "Right idea. Same as candy — when there's a candy shortage, prices climb.",
          },
          {
            label: "Houses always go up forever",
            emoji: "🚀",
            style: "risky",
            delta: { mood: 3, risk: 5, health: -3 },
            consequence:
              "False. Houses can stay flat or even drop for years.",
          },
          {
            label: "Houses always go down — they crumble eventually",
            emoji: "🏚️",
            style: "risky",
            delta: { mood: -2, risk: 4, health: -2 },
            consequence:
              "Also false. Most houses gain value over long periods, just bumpily.",
          },
        ],
        educational:
          "House prices change with how many people want to buy vs sell. Over long periods they usually go up, but they can dip too.",
        realLife:
          "Knowing 'prices move both ways' helps families make calmer decisions about when to buy or sell.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Evaluate",
        difficulty: "Medium",
        title: "'Renting Is Throwing Money Away'",
        story:
          "Your aunt insists 'renting is just throwing money away — buy as soon as you can.' You're 17 and starting to think about adulthood. Is she right?",
        choices: [
          {
            label: "Sometimes — it depends on time horizon, total carrying cost, and stability. Renting can absolutely make sense in early 20s",
            emoji: "⚖️",
            style: "smart",
            delta: { health: 7, opportunity: 6, savings: 4, risk: -4 },
            consequence:
              "Nuanced + correct. 'Always buy' and 'always rent' are both wrong.",
          },
          {
            label: "Yes — buy a house the moment you turn 18, however you can swing it",
            emoji: "🏠",
            style: "risky",
            delta: { debt: 12, cash: -8, savings: -6, risk: 12, mood: 3, health: -4 },
            consequence:
              "Buying without a down payment, stable income, and time horizon usually destroys wealth.",
          },
          {
            label: "No — renting is always better, never own anything",
            emoji: "🚪",
            style: "risky",
            delta: { opportunity: -4, mood: -1, risk: 3 },
            consequence:
              "Also extreme. Long-term, owning often builds wealth — when timed right.",
          },
          {
            label: "Learn how to actually compare rent vs buy: down payment + closing + maintenance + insurance + tax + opportunity cost vs monthly rent + invest the difference",
            emoji: "📊",
            style: "smart",
            delta: { health: 8, opportunity: 7, savings: 5, business: 3, risk: -3 },
            consequence:
              "Adult-level analysis. You'll make a good decision when the time actually comes.",
          },
        ],
        educational:
          "The 'rent vs buy' choice is a math problem AND a life-stage problem. With a horizon under 5 years, transaction costs (closing, agent fees, maintenance) usually make renting cheaper. Beyond that, the equation depends on local price-to-rent ratios. 'Renting is throwing money away' ignores that owning has its own large recurring costs.",
        realLife:
          "Modern personal finance calculators (NYTimes rent-vs-buy is a classic) show that for many city + age combinations, renting and investing the difference outperforms buying. The right answer is local and personal, not universal.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Evaluate",
        difficulty: "Advanced",
        title: "House Hack vs Index",
        story:
          "You're 23. A coworker pitches: buy a 3-bedroom for $380K with 5% down (FHA), live in one room, rent the other two for $1,400/mo combined to cover most of the mortgage. Versus: keep renting cheaply, max your Roth + 401(k) match.",
        choices: [
          {
            label: "House hacking can work IF you can hold ~7+ years, you've stress-tested vacancy and repairs, AND you wouldn't sacrifice retirement contributions",
            emoji: "📊",
            style: "smart",
            delta: { investment: 6, business: 6, opportunity: 6, debt: 8, health: 6, risk: 3 },
            consequence:
              "Sophisticated answer. House hacking is real wealth-builder for some — and a financial trap for others.",
          },
          {
            label: "Buy immediately — renting is throwing money away, period",
            emoji: "🏠",
            style: "risky",
            delta: { debt: 14, cash: -8, savings: -8, investment: -4, risk: 12, mood: 3, health: -4 },
            consequence:
              "5% down + first-year repairs + tenant turnover can wipe equity instantly. The dogma is expensive.",
          },
          {
            label: "Stay renting cheaply, max Roth + 401(k) match, build a real down payment over 3-5 years",
            emoji: "📈",
            style: "smart",
            delta: { savings: 10, investment: 8, opportunity: 7, health: 7, risk: -4, mood: -2 },
            consequence:
              "Patient + powerful. Most successful long-term homeowners did exactly this first.",
          },
          {
            label: "Buy 3 rental properties using maximum leverage — 'real estate always wins'",
            emoji: "🏢",
            style: "risky",
            delta: { investment: 8, debt: 18, cash: -10, risk: 18, business: 4, health: -8 },
            consequence:
              "Leveraged real estate is how 2008-style wipeouts happen. Concentration + leverage in a cyclical asset is dangerous.",
          },
        ],
        educational:
          "Real estate IS a real long-term asset class — but it's cyclical, illiquid, and concentration-heavy. Strategies like house hacking can outperform pure index investing IF the buyer has time horizon, repair reserves, and tenant tolerance. Without those, leverage on a cyclical asset is one of the highest-risk things a young person can do.",
        realLife:
          "The 2008 housing crash wiped out the wealth of millions of leveraged buyers. The next decade rewarded buyers who survived. The boring path — index investing while building a real down payment — outperformed more aggressive paths for the median young investor.",
        xpReward: 48,
        coinReward: 34,
      },
    },
  },

  // ── 16. Trade War / Tariff Shock (world) ─────────────────────────────────
  {
    id: "ec-trade-war",
    category: "geopolitical",
    turnType: "world",
    baseConcept: "Tariffs and trade policy",
    icon: "🚢",
    vibe: "storm",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Analyze",
        difficulty: "Easy",
        title: "Toys From Far Away Cost More",
        story:
          "Two big kingdoms started arguing and added EXTRA fees on each other's stuff. Now toys, electronics, and games made far away cost more.",
        choices: [
          {
            label: "Wait on big purchases and look for stuff made closer to home",
            emoji: "🔍",
            style: "smart",
            delta: { savings: 5, opportunity: 4, health: 5, risk: -3 },
            consequence:
              "Smart shopper. You found similar things at lower prices.",
          },
          {
            label: "Spend extra coins on imported stuff anyway",
            emoji: "🛒",
            style: "risky",
            delta: { cash: -8, savings: -3, mood: 2, risk: 5, health: -3 },
            consequence:
              "Same toys, way more coins. Treasury hurting.",
          },
          {
            label: "Learn what 'tariff' means and ask grown-ups about it",
            emoji: "📚",
            style: "smart",
            delta: { opportunity: 5, health: 5, mood: 2, risk: -2 },
            consequence:
              "Curiosity wins. Understanding the news makes you a smarter saver.",
          },
        ],
        educational:
          "When countries add fees on each other's goods (tariffs), prices for those goods go up. Shoppers can adjust by waiting, switching brands, or buying local.",
        realLife:
          "Trade fights happen in the real world. Families notice them at the store before they read about them in the news.",
        xpReward: 18,
        coinReward: 12,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Analyze",
        difficulty: "Medium",
        title: "Tariffs in the Headlines",
        story:
          "New tariffs hit imported electronics and parts. The phone you wanted just jumped from $799 to $899. Your part-time savings are at $720.",
        choices: [
          {
            label: "Delay the purchase, save the extra, look for last-gen or refurbished options",
            emoji: "📱",
            style: "smart",
            delta: { savings: 6, cash: -2, opportunity: 5, mood: -2, health: 5, risk: -3 },
            consequence:
              "Practical. Last-gen phones are 95% as good for 60% the price.",
          },
          {
            label: "Buy now on a buy-now-pay-later plan to lock in 'before prices go higher'",
            emoji: "💳",
            style: "risky",
            delta: { debt: 12, risk: 10, cash: -3, mood: 3, health: -4 },
            consequence:
              "BNPL is debt with another name. You overpaid AND took on a payment plan.",
          },
          {
            label: "Get really angry on social media — but keep buying everything imported anyway",
            emoji: "😤",
            style: "risky",
            delta: { mood: -3, cash: -5, risk: 4, health: -2 },
            consequence:
              "Venting changes nothing. Your wallet still pays the tariff.",
          },
          {
            label: "Use this as a budgeting moment — what 'imported' purchases can you adjust this year?",
            emoji: "📊",
            style: "smart",
            delta: { savings: 5, opportunity: 5, health: 5, risk: -3 },
            consequence:
              "Big-picture thinking. You found multiple smaller wins, not just one battle.",
          },
        ],
        educational:
          "Tariffs raise the prices of affected goods AND of substitutes whose suppliers can now charge more. Smart consumers respond by delaying, substituting, or switching to refurbished/last-gen versions. Borrowing to pre-empt 'future increases' is almost always worse than waiting.",
        realLife:
          "Across recent tariff cycles, electronics, appliances, and auto parts saw clear price spikes. Households that adjusted upgrade cycles saved real money without losing functionality.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Analyze",
        difficulty: "Advanced",
        title: "Tariff Shock and Your Portfolio",
        story:
          "A new round of broad tariffs takes effect. Markets fall sharply on global growth concerns, the dollar moves, certain sectors (autos, semis, retail) drop more than others. Your diversified portfolio is down 9% in a week.",
        choices: [
          {
            label: "Stay diversified, continue scheduled contributions, rebalance to target weights, avoid concentrated bets on the macro outcome",
            emoji: "🛡️",
            style: "smart",
            delta: { investment: 6, savings: 3, opportunity: 5, health: 7, risk: -4 },
            consequence:
              "Evidence-based response. Most macro shocks reverse partially within 6-18 months; investors who stayed disciplined captured the rebound.",
          },
          {
            label: "Sell to cash and wait for 'clarity'",
            emoji: "💸",
            style: "risky",
            delta: { cash: 6, investment: -12, opportunity: -6, risk: 4, mood: 1 },
            consequence:
              "Tariff shocks frequently reverse on policy changes you can't predict. Going to cash usually misses the rebound.",
          },
          {
            label: "Concentrate aggressively into 'tariff winners' (domestic industrials, defense)",
            emoji: "🎯",
            style: "risky",
            delta: { investment: 4, risk: 12, opportunity: 2, savings: -4 },
            consequence:
              "Macro thematic bets are notoriously hard to time. Sector rotations whipsaw concentrated portfolios.",
          },
          {
            label: "Use this as a tax-loss harvesting opportunity while staying invested in similar exposure",
            emoji: "🧾",
            style: "smart",
            delta: { investment: 4, cash: 3, opportunity: 6, health: 5, risk: -3 },
            consequence:
              "Sophisticated. You banked tax losses without exiting the recovery.",
          },
        ],
        educational:
          "Tariff shocks create sharp short-term volatility but historically have not derailed broad market trends over multi-year horizons. Evidence-based responses are: maintain diversification, continue scheduled contributions, rebalance, and tax-loss harvest. Going to cash and concentrated 'tariff winner' bets are both forms of macro market timing — both have poor long-term track records for retail investors.",
        realLife:
          "Across multiple recent tariff episodes (2018-2019, 2025), investors who stayed the course outperformed those who tried to trade the policy news. Macro is hard to predict; discipline is not.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },

  // ── 17. Stimulus Wave (macro) ────────────────────────────────────────────
  {
    id: "ec-stimulus-wave",
    category: "inflation",
    turnType: "macro",
    baseConcept: "Stimulus and windfall money",
    icon: "💰",
    vibe: "sun",
    ageVariants: {
      "10-13": {
        ageBand: "10-13",
        bloomLevel: "Apply",
        difficulty: "Easy",
        title: "Bonus Coins From the Treasury",
        story:
          "The big kingdom sent every family some bonus coins this month to help when prices were tough. You got a little extra too.",
        choices: [
          {
            label: "Save most of the bonus and spend a small treat",
            emoji: "🐷",
            style: "smart",
            delta: { savings: 8, cash: -2, mood: 3, health: 6, risk: -4 },
            consequence:
              "Best of both worlds. The kingdom is stronger AND you celebrated a bit.",
          },
          {
            label: "Spend all of it on stuff you don't really need",
            emoji: "🛒",
            style: "risky",
            delta: { cash: -8, mood: 4, savings: -3, risk: 5, health: -3 },
            consequence:
              "Fun for a day, gone forever. The bonus didn't strengthen the kingdom.",
          },
          {
            label: "Donate part of it to a kingdom that needs more help",
            emoji: "🤝",
            style: "balanced",
            delta: { savings: 3, cash: -3, mood: 6, health: 5, opportunity: 3 },
            consequence:
              "Generous and grown-up. Citizens are inspired by your example.",
          },
        ],
        educational:
          "Sometimes governments give people extra money in tough times. Saving most of a windfall (instead of spending it all) makes it work way harder.",
        realLife:
          "Even small bonuses or surprise gifts add up if you save the bulk and spend a little. Adults who do this build big safety nets over time.",
        xpReward: 18,
        coinReward: 14,
      },
      "14-17": {
        ageBand: "14-17",
        bloomLevel: "Apply",
        difficulty: "Medium",
        title: "Stimulus Check Decision",
        story:
          "The government issues a $600 stimulus check during a tough economic period. You're 17, working part-time, with $250 in savings and a $150 phone repair bill due.",
        choices: [
          {
            label: "Pay the phone bill, top up your emergency savings, keep $50 for a small reward",
            emoji: "🛡️",
            style: "smart",
            delta: { savings: 8, cash: 3, health: 7, mood: 2, risk: -5 },
            consequence:
              "Best practical use. Real bills handled, cushion built, small celebration.",
          },
          {
            label: "Spend it all on a new game console you've wanted",
            emoji: "🎮",
            style: "risky",
            delta: { cash: -8, savings: -2, mood: 5, risk: 5, opportunity: -3, health: -3 },
            consequence:
              "Console depreciates. The next surprise expense will hurt twice as much.",
          },
          {
            label: "Put it all in a memecoin you saw on TikTok",
            emoji: "🚀",
            style: "risky",
            delta: { investment: 4, savings: -10, risk: 14, mood: 3, health: -6 },
            consequence:
              "Speculation with windfall money is still speculation. When it crashes you're back to broke.",
          },
          {
            label: "Open a Roth IRA and contribute the $600 toward retirement (legal at any age with earned income)",
            emoji: "📈",
            style: "smart",
            delta: { investment: 8, savings: -2, opportunity: 6, health: 5, risk: -2 },
            consequence:
              "Quietly genius. $600 invested at 17 at ~8% real return ≈ $13,000+ by retirement.",
          },
        ],
        educational:
          "Windfalls amplify habits — savers save more, spenders spend more. The disciplined response is: handle real bills first, top up the emergency fund, then either invest the rest or treat yourself with a SMALL portion. Investing windfalls early is one of the most powerful long-term moves available.",
        realLife:
          "Surveys of past stimulus recipients consistently show that the people who saved or invested most of it built measurable wealth gaps over those who spent it on consumer goods.",
        xpReward: 32,
        coinReward: 24,
      },
      "18-20": {
        ageBand: "18-20",
        bloomLevel: "Apply",
        difficulty: "Advanced",
        title: "Stimulus, Tax Refund, and Inflation",
        story:
          "A combined stimulus + tax refund hits your account: $2,400. You're 22 with a $5,800 emergency fund (target $9,000), $2,300 in credit card debt at 19% APR, no Roth IRA yet, and inflation is running ~5%.",
        choices: [
          {
            label: "Wipe the credit card debt entirely (~$2,300), put the remainder toward emergency fund",
            emoji: "🛡️",
            style: "smart",
            delta: { debt: -14, savings: 4, cash: -3, health: 8, opportunity: 5, risk: -6 },
            consequence:
              "Highest-return move available. Killing 19% APR debt is a guaranteed return that beats almost any investment.",
          },
          {
            label: "Open a Roth IRA and put the full $2,400 in",
            emoji: "📈",
            style: "balanced",
            delta: { investment: 8, debt: 4, opportunity: 5, health: 4, risk: 2 },
            consequence:
              "Long-term great, but carrying 19% APR debt while investing at expected ~8% is a losing trade today.",
          },
          {
            label: "Keep the cash in a checking account 'in case of emergencies'",
            emoji: "🪙",
            style: "risky",
            delta: { cash: 4, savings: -2, opportunity: -5, risk: 4, health: -2 },
            consequence:
              "Cash sitting at 0% during 5% inflation loses real purchasing power AND the credit card keeps charging interest.",
          },
          {
            label: "Spend it on a vacation — 'you've earned it'",
            emoji: "✈️",
            style: "risky",
            delta: { cash: -10, debt: 6, mood: 6, savings: -4, risk: 8, health: -4 },
            consequence:
              "Lifestyle inflation on a windfall while in debt is one of the most regretted personal finance moves.",
          },
        ],
        educational:
          "Windfall priority order for most young adults: (1) wipe high-interest debt, (2) build/maintain emergency fund, (3) capture employer 401(k) match, (4) Roth IRA, (5) discretionary. Treating a stimulus or refund as 'free money' to spend is the single most consistent pattern that prevents young adults from building wealth in their 20s.",
        realLife:
          "Behavioral finance studies show that disciplined application of even modest windfalls compounds into significant wealth differences over a decade. The decision rule matters more than the amount.",
        xpReward: 45,
        coinReward: 32,
      },
    },
  },
];
