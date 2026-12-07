import type { SwipeEvent, LifeStage } from "../types/interactions";
import { PLAIN_1820 } from "./swipePlain1820";

/**
 * Phase 1 — the swipe deck IS the main story loop.
 *
 * - 18 standalone cards (one of which is the rare prep-variant)
 * - 4 multi-card mini-arcs (3 cards each, branching from card 1)
 * - 7 life stages covered: school | first-job | college | side-hustle |
 *   family | macro | business
 * - Every card has explicit 10-13 / 14-17 / 18-20 copy (linter requires it)
 * - No pre-choice educational text. All teaching happens in advisor reactions.
 */

// ─── Helpers ────────────────────────────────────────────────────────────────

const xp = 15;
const coin = 5;

// ─── Standalone cards ───────────────────────────────────────────────────────

const STANDALONE_EVENTS: SwipeEvent[] = [
  // ── school (4) ───────────────────────────────────────────────────────────
  {
    id: "swipe-school-allowance-cut",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "school",
    icon: "💸",
    cardText: "Your weekly allowance is cut in half this month. How do you cover snacks?",
    leftLabel: "Skip snacks",
    rightLabel: "Use savings",
    leftTone: "neutral",
    rightTone: "save",
    leftOutcome: { cash: 4, mood: -6, health: -3 },
    rightOutcome: { cash: -2, savings: -5, mood: 3, health: 2 },
    leftAdvisorReaction: "Hm. A small ache today, no creditor knocking tomorrow.",
    rightAdvisorReaction: "Quiet move. The chest exists for exactly this kind of weather.",
    leftAdvisorReactionMaeve: "Ah. A small ache today, no debt tugging at tomorrow.",
    rightAdvisorReactionMaeve: "There. That's exactly the weather the savings were planted for.",
    leftConsequencePreview: "Mood -6",
    rightConsequencePreview: "Savings -5",
    shortLesson: "When income drops, cut wants first; tap savings before debt.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Allowance got smaller this month. How do you handle snack money?",
        shortLesson: "Wants can wait. Savings are a tool, not a treat.",
      },
      "18-20": {
        cardText: "Your part-time hours got cut. How do you cover discretionary spend this month?",
        shortLesson: "Trim variable spend before drawing emergency reserves.",
      },
    },
  },
  {
    id: "swipe-school-lunch-loan",
    speaker: "fomo-friend",
    kind: "swipe",
    lifeStage: "school",
    icon: "🥪",
    cardText: "A friend forgot lunch money and asks to borrow $5. They forget to pay back sometimes.",
    leftLabel: "Lend it",
    rightLabel: "Share food",
    leftTone: "spend",
    rightTone: "neutral",
    leftOutcome: { cash: -5, mood: 4, opportunity: 2, risk: 4 },
    rightOutcome: { cash: 1, mood: 6, health: -2 },
    leftConsequencePreview: "Cash -5, Mood +4",
    rightConsequencePreview: "Mood +6, Health -2",
    leftAdvisorReaction: "Generous, Sire. Just remember whose pocket it left from.",
    rightAdvisorReaction: "Hm. The bond stays clean — and so does your ledger.",
    leftAdvisorReactionMaeve: "Kind. Just notice the thread it pulled from your own balance.",
    rightAdvisorReactionMaeve: "So — the friendship stays warm, the weave intact.",
    shortLesson: "Friend loans you can't afford to lose are gifts in disguise.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Your friend forgot lunch money. They sometimes forget to pay back. What do you do?",
        shortLesson: "If you'd be sad if they don't pay back, share food instead.",
      },
      "18-20": {
        cardText: "A roommate is short on lunch and asks for $5. They've ghosted small loans before.",
        shortLesson: "Treat un-collectible IOUs as gifts up front — protects the relationship.",
      },
    },
  },
  {
    id: "swipe-school-fair-fee",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "school",
    icon: "🔬",
    cardText: "The science fair entry fee is $20. You really want to compete. Pay or sit it out?",
    leftLabel: "Sit out",
    rightLabel: "Pay fee",
    leftTone: "neutral",
    rightTone: "spend",
    leftOutcome: { cash: 3, mood: -8, opportunity: -8, savings: 1 },
    rightOutcome: { cash: -8, mood: 6, opportunity: 10, business: 3 },
    leftConsequencePreview: "Mood -8, Opportunity -8",
    rightConsequencePreview: "Opportunity +10, Cash -8",
    leftAdvisorReaction: "Coin held, but a small door closed without us looking through it.",
    rightAdvisorReaction: "Spent, yes — but on the kind of thing that tends to repay itself.",
    leftAdvisorReactionMaeve: "Saved, yes — but a small door drifted closed in the breeze.",
    rightAdvisorReactionMaeve: "A seed planted. The kind that tends to bloom on its own.",
    shortLesson: "Spending on growth is different from spending on stuff.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Science fair costs $20 to enter. You want to join. Skip it or pay?",
        shortLesson: "Some things you pay for grow you. Others just pass the time.",
      },
      "18-20": {
        cardText: "A regional competition entry costs $20 with prize money + a portfolio line. Enter?",
        shortLesson: "Investments in skills and access often beat investments in stuff.",
      },
    },
  },
  {
    id: "swipe-school-streaming-sub",
    speaker: "fomo-friend",
    kind: "swipe",
    lifeStage: "school",
    icon: "📱",
    cardText: "Your favorite app starts charging $7/month. You barely use it. Subscribe or cancel?",
    leftLabel: "Cancel",
    rightLabel: "Subscribe",
    leftTone: "save",
    rightTone: "spend",
    leftOutcome: { cash: 4, mood: -3, savings: 2 },
    rightOutcome: { cash: -7, mood: 4, opportunity: -2 },
    leftConsequencePreview: "Cash +4, Mood -3",
    rightConsequencePreview: "Cash -7, Mood +4",
    leftAdvisorReaction: "A modest 'no'. They stack up quietly, those.",
    rightAdvisorReaction: "Small streams. They look harmless until you turn around.",
    leftAdvisorReactionMaeve: "A small 'no'. They gather like dew, unnoticed.",
    rightAdvisorReactionMaeve: "Small currents. Soft at first, then they pull.",
    leftDelayed: { afterTurns: 3, delta: { savings: 4 }, message: "Skipped sub savings stacked up." },
    rightDelayed: { afterTurns: 3, delta: { cash: -10 }, message: "Three more months of that sub. It bit." },
    shortLesson: "Subscriptions feel cheap once but expensive across a year.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "An app you don't use much wants $7 a month. Cancel or keep it?",
        shortLesson: "Things that take a tiny bit every month can take a lot in a year.",
      },
      "18-20": {
        cardText: "$7/mo subscription is up for renewal. Usage is low. Cancel or keep?",
        shortLesson: "Annualize recurring costs before deciding — $7/mo is $84/yr.",
      },
    },
  },

  // ── first-job (3) ────────────────────────────────────────────────────────
  {
    id: "swipe-job-tip-share",
    speaker: "the-boss",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "💵",
    cardText: "Your shift was packed. Manager says split tips with the slow-shift crew. Push back?",
    leftLabel: "Accept split",
    rightLabel: "Push back",
    leftTone: "neutral",
    rightTone: "neutral",
    leftOutcome: { cash: -4, mood: -3, business: 5 },
    rightOutcome: { cash: 5, mood: -5, business: -8, risk: 5 },
    leftConsequencePreview: "Business +5, Cash -4",
    rightConsequencePreview: "Business -8, Cash +5",
    leftAdvisorReaction: "The kitchen will remember. They always do.",
    rightAdvisorReaction: "A heavy purse tonight. A cooler welcome tomorrow.",
    leftAdvisorReactionMaeve: "The kitchen will remember. Threads have long memories.",
    rightAdvisorReactionMaeve: "A warmer hand tonight. A cooler welcome by morning, perhaps.",
    shortLesson: "Workplace reputation is a long-term asset.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "You did most of the chores. Mom says split the chore money fairly with siblings. Argue?",
        shortLesson: "Sometimes splitting is fair, even when it doesn't feel even.",
      },
      "18-20": {
        cardText: "Pooled-tip policy looks unfair on a busy night. Escalate to manager or accept?",
        shortLesson: "Picking the right battles preserves your professional standing.",
      },
    },
  },
  {
    id: "swipe-job-paycheck-day",
    speaker: "fomo-friend",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "🧾",
    cardText: "First real paycheck just hit. Your friends want to celebrate at a fancy dinner. Join?",
    leftLabel: "Save most",
    rightLabel: "Splurge",
    leftTone: "save",
    rightTone: "spend",
    leftOutcome: { cash: -4, savings: 8, mood: 2 },
    rightOutcome: { cash: -15, mood: 8, savings: 0, opportunity: -3 },
    leftConsequencePreview: "Savings +8, Cash -4",
    rightConsequencePreview: "Cash -15, Mood +8",
    leftAdvisorReaction: "Future-you nodded. Then present-you went out anyway. Good balance.",
    rightAdvisorReaction: "Ah, the celebration. Once is a story; twice is a pattern.",
    leftAdvisorReactionMaeve: "Future-you smiled. Present-you wandered out anyway — a soft balance.",
    rightAdvisorReactionMaeve: "So — the bright spark. Lovely once; a pattern if it returns.",
    shortLesson: "\"Pay yourself first\" turns one good paycheck into many.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "You earned $20 doing yard work. Friends want ice cream. Save most or treat yourself?",
        shortLesson: "Saving first leaves room to celebrate without regret.",
      },
      "18-20": {
        cardText: "First paycheck dropped. The group chat wants $80 dinner. Save 80% or join in full?",
        shortLesson: "Automate savings on payday so the rest is truly yours to spend.",
      },
    },
  },
  {
    id: "swipe-job-uniform",
    speaker: "the-boss",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "👕",
    cardText: "Job needs you in proper clothes. Cheap fast-fashion or sturdier $40 set that lasts a year?",
    leftLabel: "Cheap set",
    rightLabel: "Sturdy set",
    leftTone: "spend",
    rightTone: "spend",
    leftOutcome: { cash: -10, mood: 1, debt: 2, risk: 3 },
    rightOutcome: { cash: -35, mood: 4, savings: -5, risk: -3 },
    leftConsequencePreview: "Cash -10, Risk +3",
    rightConsequencePreview: "Cash -35, Savings -5",
    leftAdvisorReaction: "Hm. Cheap thrice is rarely cheaper than good once.",
    rightAdvisorReaction: "Hm. Quality has a way of feeling expensive only at the till.",
    leftAdvisorReactionMaeve: "Thrice-replaced is rarely lighter than once-well-chosen.",
    rightAdvisorReactionMaeve: "Ah. Good cloth wears its price only at the threshold.",
    leftDelayed: { afterTurns: 2, delta: { cash: -12 }, message: "The cheap set tore. You bought again." },
    shortLesson: "Cost-per-wear beats sticker price for repeat-use items.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "You need shoes for sports. $15 cheap pair or $40 strong pair that lasts the season?",
        shortLesson: "How long it lasts matters, not just how much it costs today.",
      },
      "18-20": {
        cardText: "Work uniform: $10 fast-fashion or $40 quality that survives a year of weekly wear?",
        shortLesson: "Calculate cost-per-use, not sticker price, for staples you re-buy.",
      },
    },
  },

  // ── college (3) ──────────────────────────────────────────────────────────
  {
    id: "swipe-college-textbook",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "college",
    icon: "📚",
    cardText: "A textbook is $180 new. A used copy or library reserve covers most of it. Buy new?",
    leftLabel: "Library copy",
    rightLabel: "Buy new",
    leftTone: "save",
    rightTone: "spend",
    leftOutcome: { cash: 4, savings: 3, mood: -2, opportunity: -2 },
    rightOutcome: { cash: -25, debt: 8, mood: 4, opportunity: 3 },
    leftConsequencePreview: "Cash +4, Savings +3",
    rightConsequencePreview: "Cash -25, Debt +8",
    leftAdvisorReaction: "Same words, lighter purse. The professor won't know.",
    rightAdvisorReaction: "Convenience taxes us politely. We pay it anyway.",
    leftAdvisorReactionMaeve: "Same words, lighter weight. The room will never notice.",
    rightAdvisorReactionMaeve: "Convenience asks softly. We answer anyway.",
    shortLesson: "Frugal with the routine, generous with the unusual — not the other way.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Class needs a workbook. Borrow from a friend or buy a brand-new copy?",
        shortLesson: "Borrowing first leaves money for things you really need.",
      },
      "18-20": {
        cardText: "Textbook: $180 new vs free library reserve + $30 used copy. Tight semester.",
        shortLesson: "Default to used / borrowed for one-semester texts. Buy only must-keep references.",
      },
    },
  },
  {
    id: "swipe-college-meal-prep",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "college",
    icon: "🍜",
    cardText: "You're broke and busy. Meal-prep dinners ($20/wk) or rotate cheap takeout ($55/wk)?",
    leftLabel: "Takeout",
    rightLabel: "Meal prep",
    leftTone: "spend",
    rightTone: "save",
    leftOutcome: { cash: -25, mood: 5, health: -6, savings: -3 },
    rightOutcome: { cash: -10, mood: -2, health: 4, savings: 5 },
    leftConsequencePreview: "Cash -25, Health -6",
    rightConsequencePreview: "Cash -10, Savings +5",
    leftAdvisorReaction: "Quick today. Heavier in a quiet way over weeks.",
    rightAdvisorReaction: "An hour spent in the kitchen. A small fortune kept.",
    leftAdvisorReactionMaeve: "Quick today. The weight accrues quietly, like fog.",
    rightAdvisorReactionMaeve: "An hour at the hearth. A garden's worth of savings kept.",
    shortLesson: "Time is money — but small habits compound either way.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Pack lunch from home or buy lunch at school every day for a week?",
        shortLesson: "Packing lunch saves money you can use for things that last.",
      },
      "18-20": {
        cardText: "Tight week: $20 meal prep vs $55 weekly takeout. Pick a habit.",
        shortLesson: "Weekly habits compound — $35 saved/wk is $1,820/yr.",
      },
    },
  },
  // ── side-hustle (3) ──────────────────────────────────────────────────────
  {
    id: "swipe-hustle-rate-raise",
    speaker: "hustle-cousin",
    kind: "swipe",
    lifeStage: "side-hustle",
    icon: "💰",
    cardText: "Your tutoring is fully booked. Raise your rate 25% and risk losing one student?",
    leftLabel: "Hold rate",
    rightLabel: "Raise rate",
    leftTone: "neutral",
    rightTone: "neutral",
    leftOutcome: { cash: 5, business: -3, opportunity: -5, mood: -2 },
    rightOutcome: { cash: 10, business: 8, opportunity: 5, risk: 4 },
    leftConsequencePreview: "Cash +5, Opportunity -5",
    rightConsequencePreview: "Cash +10, Business +8",
    leftAdvisorReaction: "A queue at the door is flattering — until your hands give out.",
    rightAdvisorReaction: "When the line grows, the price often should too. Old rule.",
    leftAdvisorReactionMaeve: "A queue is a lovely warmth — until your hands begin to ache.",
    rightAdvisorReactionMaeve: "When demand swells, the price tends to rise with the tide.",
    shortLesson: "If you're fully booked, your rate is too low.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Everyone wants you to walk their dog. Charge a little more and maybe lose one?",
        shortLesson: "When lots of people want what you do, you can charge a bit more.",
      },
      "18-20": {
        cardText: "Tutoring is fully booked at $25/hr. Raise to $32 and risk losing a student?",
        shortLesson: "A waitlist is a price-signal. Raise until demand and supply match.",
      },
    },
  },
  {
    id: "swipe-hustle-late-client",
    speaker: "the-boss",
    kind: "swipe",
    lifeStage: "side-hustle",
    icon: "⏳",
    cardText: "A client owes you for three sessions and keeps stalling. Drop them or keep working?",
    leftLabel: "Keep working",
    rightLabel: "Pause work",
    leftTone: "neutral",
    rightTone: "neutral",
    leftOutcome: { cash: -8, business: -5, mood: -8, risk: 8 },
    rightOutcome: { cash: 0, business: 3, mood: 4, risk: -5 },
    leftConsequencePreview: "Cash -8, Mood -8",
    rightConsequencePreview: "Risk -5, Mood +4",
    leftAdvisorReaction: "Hm. We taught them what 'invoice' means to us. They were paying attention.",
    rightAdvisorReaction: "A polite line in the sand. Most clients respect it once it's drawn.",
    leftAdvisorReactionMaeve: "There. We showed them how lightly we held the boundary. They noticed.",
    rightAdvisorReactionMaeve: "A clean thread drawn. Most clients follow it once it's there.",
    shortLesson: "Free work today turns into more free work tomorrow.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Neighbor hasn't paid you for raking leaves yet. Keep raking or stop until they pay?",
        shortLesson: "It's okay to ask for what you've earned before doing more work.",
      },
      "18-20": {
        cardText: "Client owes for 3 invoices. Keep delivering or pause until paid?",
        shortLesson: "Net-30 with a stop-work clause protects micro-businesses.",
      },
    },
  },
  {
    id: "swipe-hustle-equipment",
    speaker: "hustle-cousin",
    kind: "swipe",
    lifeStage: "side-hustle",
    icon: "🎙️",
    cardText: "A $120 mic would make your gigs sound pro. Buy now on credit or save up first?",
    leftLabel: "Save up",
    rightLabel: "Buy on credit",
    leftTone: "save",
    rightTone: "borrow",
    leftOutcome: { cash: 0, business: -3, mood: -3, savings: -8 },
    rightOutcome: { cash: -30, debt: 18, business: 8, opportunity: 5 },
    leftConsequencePreview: "Savings -8, Business -3",
    rightConsequencePreview: "Cash -30, Debt +18",
    leftAdvisorReaction: "Slow road. Quiet road. Yours all the way.",
    rightAdvisorReaction: "Bold, Sire. The gigs had better arrive on schedule.",
    leftAdvisorReactionMaeve: "Slow current, calm water. Yours alone to row.",
    rightAdvisorReactionMaeve: "Bold. The tide had better come in on time.",
    leftDelayed: { afterTurns: 4, delta: { business: 5, cash: 5 }, message: "Saved-up mic finally paid for itself." },
    rightDelayed: { afterTurns: 4, delta: { debt: -8, business: 3 }, message: "Mic is paying its loan back, slowly." },
    shortLesson: "Borrow only for things that will earn more than they cost.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "A nicer paint set costs $20. Save up over weeks or ask Mom to buy it now?",
        shortLesson: "Waiting for things makes them feel even better when you get them.",
      },
      "18-20": {
        cardText: "$120 mic upgrade for gig work. Save up first or buy on credit now?",
        shortLesson: "Productive debt earns more than it costs. Consumer debt does the opposite.",
      },
    },
  },

  // ── family (2) ───────────────────────────────────────────────────────────
  {
    id: "swipe-family-gift-split",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "family",
    icon: "🎁",
    cardText: "Three siblings split a $90 birthday gift for Mom. Pay your $30 or beg off this round?",
    leftLabel: "Beg off",
    rightLabel: "Pay $30",
    leftTone: "neutral",
    rightTone: "spend",
    leftOutcome: { cash: 5, mood: -10, opportunity: -3, business: -3 },
    rightOutcome: { cash: -30, mood: 8, opportunity: 3, savings: -2 },
    leftConsequencePreview: "Mood -10, Cash +5",
    rightConsequencePreview: "Cash -30, Mood +8",
    leftAdvisorReaction: "A coin saved, a chair empty. The math works either way.",
    rightAdvisorReaction: "Hm. Worth it — and worth a line in next month's budget.",
    leftAdvisorReactionMaeve: "A coin kept, a chair empty. The weight balances either way.",
    rightAdvisorReactionMaeve: "There. Worth it — and worth weaving into next month's pattern.",
    shortLesson: "Predictable family expenses belong on a savings calendar.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Sister and brother want to split a $30 gift for Dad. Pay $10 or skip your part?",
        shortLesson: "Plan for birthdays — they happen the same day every year.",
      },
      "18-20": {
        cardText: "Sibling group chat: $30 each for Mom's birthday. Pay or sit it out?",
        shortLesson: "Calendar predictable family costs into your monthly budget.",
      },
    },
  },
  {
    id: "swipe-family-cousin-loan",
    speaker: "hustle-cousin",
    kind: "swipe",
    lifeStage: "family",
    icon: "🤝",
    cardText: "Your cousin pitches a juice-stand idea and asks for a $50 loan. They've started, then stopped, twice.",
    leftLabel: "Politely decline",
    rightLabel: "Lend $50",
    leftTone: "save",
    rightTone: "spend",
    leftOutcome: { cash: 3, mood: -4, opportunity: -2 },
    rightOutcome: { cash: -50, mood: 4, business: 2, risk: 10, opportunity: 4 },
    leftConsequencePreview: "Mood -4, Cash +3",
    rightConsequencePreview: "Cash -50, Risk +10",
    leftAdvisorReaction: "A gentle no, well delivered. Both purses survive.",
    rightAdvisorReaction: "Then call it a gift in your own ledger. Saves the heart later.",
    leftAdvisorReactionMaeve: "A gentle no, warmly held. Both ends of the rope intact.",
    rightAdvisorReactionMaeve: "Then call it a gift in your own quiet balance. The heart settles easier.",
    leftDelayed: { afterTurns: 3, delta: { mood: 2 }, message: "Cousin's stand never opened. You dodged it." },
    rightDelayed: { afterTurns: 3, delta: { cash: -10, mood: -4 }, message: "Stand fizzled. Loan is now a gift." },
    shortLesson: "Past behavior is the best predictor of future follow-through.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Your cousin wants $5 from your savings to buy lemons. They forget to repay sometimes.",
        shortLesson: "If you can't afford to lose it, don't lend it — even to family.",
      },
      "18-20": {
        cardText: "Cousin pitches a juice stand and asks for a $50 loan. Two prior ventures stalled.",
        shortLesson: "For family loans, assume gift; document anyway; stay friendly either way.",
      },
    },
  },

  // ── macro (2) ────────────────────────────────────────────────────────────
  {
    id: "swipe-macro-shop-closing",
    speaker: "rival-merchant",
    kind: "swipe",
    lifeStage: "macro",
    icon: "🏬",
    cardText: "Local shop is closing. Everything 60% off. Stock up on essentials or skip the frenzy?",
    leftLabel: "Skip it",
    rightLabel: "Stock up",
    leftTone: "save",
    rightTone: "spend",
    leftOutcome: { cash: 5, savings: 2, opportunity: -5 },
    rightOutcome: { cash: -30, savings: -5, mood: 5, opportunity: 8, risk: 3 },
    leftConsequencePreview: "Cash +5, Opportunity -5",
    rightConsequencePreview: "Cash -30, Opportunity +8",
    leftAdvisorReaction: "Hm. The shopkeep's smile fades quickly when you walk on by.",
    rightAdvisorReaction: "Useful, if you'd already wanted ten. Otherwise it's just a heavier shelf.",
    leftAdvisorReactionMaeve: "Ah. The shopkeeper's warmth cools as you drift past.",
    rightAdvisorReactionMaeve: "Useful, if the garden already wanted ten. Otherwise: more weight on the shelf.",
    shortLesson: "A discount is only a deal on something you actually need.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "The candy store is closing — half off! Buy a big bag or save your coins?",
        shortLesson: "Cheap stuff is still spending. \"Half off\" is still an expense.",
      },
      "18-20": {
        cardText: "Liquidation sale: 60% off. Bulk-buy essentials or stay disciplined?",
        shortLesson: "Discounts only matter on items already on your needs list.",
      },
    },
  },
  {
    id: "swipe-macro-inflation-news",
    speaker: "rival-merchant",
    kind: "swipe",
    lifeStage: "macro",
    icon: "📰",
    cardText: "News: prices climbing fast. Move idle cash into investments or hold tight?",
    leftLabel: "Hold cash",
    rightLabel: "Invest some",
    leftTone: "save",
    rightTone: "invest",
    leftOutcome: { cash: 5, savings: 3, investment: -3, mood: -3 },
    rightOutcome: { cash: -10, investment: 12, opportunity: 6, risk: 4 },
    leftConsequencePreview: "Cash +5, Savings +3",
    rightConsequencePreview: "Investment +12, Cash -10",
    leftAdvisorReaction: "Hm. The chest sits still. The world moves on without it.",
    rightAdvisorReaction: "We let it work the night shift. Modest pay, but it shows up.",
    leftAdvisorReactionMaeve: "So — the savings drowse while the tide goes out beneath them.",
    rightAdvisorReactionMaeve: "There. The coin works through the dark hours. Quietly, but it works.",
    leftDelayed: { afterTurns: 5, delta: { cash: -5, mood: -3 }, message: "Inflation chewed into your held cash." },
    shortLesson: "Cash is safe in name only — it loses ground to rising prices.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Snacks cost more this month than last. Spend less now or use your saved coins to stock up?",
        shortLesson: "When prices rise, the same coins buy less. That's inflation.",
      },
      "18-20": {
        cardText: "CPI (Consumer Price Index) print is hot. Park idle cash in a diversified index fund or stay liquid?",
        shortLesson: "Long-horizon idle cash typically underperforms diversified equities.",
      },
    },
  },

  // ── business (1) ─────────────────────────────────────────────────────────
  {
    id: "swipe-biz-refund-request",
    speaker: "rival-merchant",
    kind: "swipe",
    lifeStage: "business",
    icon: "🛍️",
    cardText: "A customer demands a refund on a used item. Policy says no. Refund anyway to keep them happy?",
    leftLabel: "Refuse refund",
    rightLabel: "Refund anyway",
    leftTone: "neutral",
    rightTone: "spend",
    leftOutcome: { cash: 3, business: -5, mood: -3, risk: 5 },
    rightOutcome: { cash: -10, business: 10, mood: 4, opportunity: 5 },
    leftConsequencePreview: "Business -5, Risk +5",
    rightConsequencePreview: "Cash -10, Business +10",
    leftAdvisorReaction: "The rule held. So did the customer's grudge.",
    rightAdvisorReaction: "A small loss today. They'll tell three friends, in my experience.",
    leftAdvisorReactionMaeve: "The rule held. So did the customer's chill.",
    rightAdvisorReactionMaeve: "A small loss today. Word travels on the wind, in my experience.",
    shortLesson: "Customer service costs little; bad reviews cost a lot.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "A kid says your lemonade was bad and wants their dollar back. Give it or stand firm?",
        shortLesson: "Sometimes giving back $1 keeps a customer for years.",
      },
      "18-20": {
        cardText: "Customer demands refund outside policy. Comp it or stand firm?",
        shortLesson: "Lifetime customer value usually exceeds the cost of a goodwill refund.",
      },
    },
  },

];

// ─── Mini-arcs (4 × 3 cards each) ───────────────────────────────────────────
// Branching: card 1's chosen side emits a branchKey ("continue" or "end").
// Cards 2/3 set requiresBranchKey="continue". Picking the "end" branch on
// card 1 (or card 2) ends the arc early without firing the later cards.

// ── Arc 1: First Job (lifeStage: first-job) ──────────────────────────────
const ARC_FIRST_JOB: SwipeEvent[] = [
  {
    id: "arc-first-job-c1",
    speaker: "the-boss",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "🧾",
    arcId: "first-job",
    arcStep: 1,
    leftBranchKey: "end",
    rightBranchKey: "continue",
    cardText: "First paycheck just landed! Cash it and spend, or set up a savings split now?",
    leftLabel: "Cash & spend",
    rightLabel: "Set split",
    leftTone: "spend",
    rightTone: "save",
    leftOutcome: { cash: 15, mood: 8, savings: 0, opportunity: -3 },
    rightOutcome: { cash: 8, savings: 8, mood: 3, opportunity: 5 },
    leftConsequencePreview: "Cash +15, Mood +8",
    rightConsequencePreview: "Cash +8, Savings +8",
    leftAdvisorReaction: "Joyful. Brief. The lesson watches from the corner.",
    rightAdvisorReaction: "Hm. Decisions made once, kept forever. Cunning.",
    leftAdvisorReactionMaeve: "Bright. Brief. The lesson watches from the doorway.",
    rightAdvisorReactionMaeve: "There. A choice made once, woven in for good. Wise.",
    shortLesson: "Automating savings makes the right choice the default choice.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "You earned $20 helping out. Spend it all on a treat, or split half to your jar?",
        shortLesson: "A jar for every purpose makes saving feel like a game.",
      },
      "18-20": {
        cardText: "First paycheck cleared. Skip the autosave and spend, or set a 20% transfer rule today?",
        shortLesson: "Automation beats willpower for repeated decisions.",
      },
    },
  },
  {
    id: "arc-first-job-c2",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "🚌",
    arcId: "first-job",
    arcStep: 2,
    requiresBranchKey: "continue",
    leftBranchKey: "end",
    rightBranchKey: "continue",
    cardText: "Two weeks in: bus pass renewal is $40. Use payday cash or pull from your new savings?",
    leftLabel: "Tap savings",
    rightLabel: "Use payday",
    leftTone: "spend",
    rightTone: "neutral",
    leftOutcome: { savings: -10, cash: 0, mood: 1, risk: 3 },
    rightOutcome: { cash: -10, savings: 4, mood: 2, opportunity: 2 },
    leftConsequencePreview: "Savings -10, Risk +3",
    rightConsequencePreview: "Cash -10, Savings +4",
    leftAdvisorReaction: "Treating savings like a tap dries the well faster than expected.",
    rightAdvisorReaction: "Income covers the month. The chest stays sealed for proper storms.",
    leftAdvisorReactionMaeve: "Drawing from savings like a stream empties the source faster than you'd think.",
    rightAdvisorReactionMaeve: "The paycheck carries the month. The reserves wait, sealed, for real weather.",
    shortLesson: "Savings is for the unexpected — recurring bills come from income.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Your weekly snack jar is empty. Refill from your savings jar or wait for next allowance?",
        shortLesson: "Savings jars stay full when only emergencies open them.",
      },
      "18-20": {
        cardText: "Routine $40 pass renewal. Pull from savings or stay on income?",
        shortLesson: "Recurring bills must live in operating budget, not the buffer.",
      },
    },
  },
  {
    id: "arc-first-job-c3",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "first-job",
    icon: "🦷",
    arcId: "first-job",
    arcStep: 3,
    requiresBranchKey: "continue",
    cardText: "A surprise dentist bill: $80. Your new savings has $90. Use it, or borrow and keep saving?",
    leftLabel: "Borrow $80",
    rightLabel: "Use savings",
    leftTone: "borrow",
    rightTone: "save",
    leftOutcome: { cash: 0, debt: 20, savings: 5, mood: -5, risk: 6 },
    rightOutcome: { savings: -20, cash: 5, mood: 6, health: 5, risk: -3 },
    leftConsequencePreview: "Debt +20, Risk +6",
    rightConsequencePreview: "Savings -20, Mood +6",
    leftAdvisorReaction: "Two strings, opposite directions. Interest sits in the middle, smiling.",
    rightAdvisorReaction: "Used as designed. Now we begin the quiet work of refilling.",
    leftAdvisorReactionMaeve: "Two threads pulled opposite ways. Interest hums in the middle, content.",
    rightAdvisorReactionMaeve: "Used as it was meant to be. Now the slow work of refilling begins.",
    shortLesson: "Emergency funds aren't really yours until you actually use them.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Your bike tire popped. $20 to fix. You have $25 saved. Use it or borrow from a sibling?",
        shortLesson: "Saving is for the bumps. Use it, then start saving again.",
      },
      "18-20": {
        cardText: "Surprise $80 dental bill. $90 in your nascent emergency fund — use it or finance it?",
        shortLesson: "Use the buffer; refill it. Don't pay interest on top of having saved.",
      },
    },
  },
];

// ── Arc 2: Phone Plan (lifeStage: school) ────────────────────────────────
const ARC_PHONE: SwipeEvent[] = [
  {
    id: "arc-phone-c1",
    speaker: "fomo-friend",
    kind: "swipe",
    lifeStage: "school",
    icon: "📱",
    arcId: "phone-plan",
    arcStep: 1,
    leftBranchKey: "end",
    rightBranchKey: "continue",
    cardText: "Your phone is dying. Grab the first deal at the mall, or spend an evening comparing plans?",
    leftLabel: "Grab first deal",
    rightLabel: "Compare plans",
    leftTone: "spend",
    rightTone: "neutral",
    leftOutcome: { cash: -25, mood: 5, debt: 10, opportunity: -8 },
    rightOutcome: { cash: -2, mood: -3, opportunity: 8 },
    leftConsequencePreview: "Cash -25, Debt +10",
    rightConsequencePreview: "Opportunity +8, Mood -3",
    leftAdvisorReaction: "Quick handshake, slow regret. An old pairing.",
    rightAdvisorReaction: "An hour with the parchments. The cheapest hour you'll ever bill.",
    leftAdvisorReactionMaeve: "Quick handshake, slow regret. The pattern is old and familiar.",
    rightAdvisorReactionMaeve: "An hour with the fine threads. The cheapest hour you'll ever spend.",
    shortLesson: "For purchases over a month's allowance, comparison-shop on purpose.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "You want a new game. Buy the first one you see, or check three stores first?",
        shortLesson: "Big purchases deserve a little homework first.",
      },
      "18-20": {
        cardText: "Phone is failing. Walk into a store today or spend an evening on a price-comparison site?",
        shortLesson: "Decision-fatigue marketing wins when you don't pre-research.",
      },
    },
  },
  {
    id: "arc-phone-c2",
    speaker: "fomo-friend",
    kind: "swipe",
    lifeStage: "school",
    icon: "🔍",
    arcId: "phone-plan",
    arcStep: 2,
    requiresBranchKey: "continue",
    leftBranchKey: "continue",
    rightBranchKey: "continue",
    cardText: "Research found two strong picks: a $25/mo prepaid plan or a $40/mo plan with insurance.",
    leftLabel: "Prepaid $25",
    rightLabel: "Insured $40",
    leftTone: "neutral",
    rightTone: "spend",
    leftOutcome: { cash: -3, savings: 5, risk: 6, opportunity: 3 },
    rightOutcome: { cash: -8, savings: 0, risk: -5, mood: 2 },
    leftConsequencePreview: "Risk +6, Savings +5",
    rightConsequencePreview: "Cash -8, Risk -5",
    leftAdvisorReaction: "A few coins kept. The risk now sits squarely on your shelf.",
    rightAdvisorReaction: "A small monthly toll, a much quieter mind. Fair trade, mostly.",
    leftAdvisorReactionMaeve: "A few coins kept. The risk drifts onto your own shoulders.",
    rightAdvisorReactionMaeve: "A small monthly thread, a calmer mind. Fair weave, mostly.",
    shortLesson: "Insurance is a price tag on the worry, not just on the gadget.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Two pencil cases: cheap one or one with a warranty if it breaks. Which fits you?",
        shortLesson: "Sometimes paying a tiny bit more avoids a bigger headache later.",
      },
      "18-20": {
        cardText: "$25 prepaid (no protection) vs $40 insured plan. Choose your risk profile.",
        shortLesson: "Insurance is rational when the loss would force you to borrow.",
      },
    },
  },
  {
    id: "arc-phone-c3",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "school",
    icon: "💧",
    arcId: "phone-plan",
    arcStep: 3,
    requiresBranchKey: "continue",
    cardText: "A month later — the phone slips into a puddle. Insurance saves you, prepaid means full repair.",
    leftLabel: "Pay full $90",
    rightLabel: "Use insurance",
    leftTone: "spend",
    rightTone: "neutral",
    leftOutcome: { cash: -30, debt: 15, savings: -10, mood: -8 },
    rightOutcome: { cash: -10, mood: 3, savings: 0, opportunity: 3 },
    leftConsequencePreview: "Cash -30, Debt +15",
    rightConsequencePreview: "Cash -10, Mood +3",
    leftAdvisorReaction: "Self-insurance works — right up until the bill walks in.",
    rightAdvisorReaction: "Ah. The premium earned its keep this month.",
    leftAdvisorReactionMaeve: "Self-insurance holds — right up until the storm arrives.",
    rightAdvisorReactionMaeve: "There. The premium earned its place this month. Notice that.",
    shortLesson: "You weigh insurance cost vs. the cost of the worst plausible day.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Your bag rips and stuff falls out. Did you spend more on the strong bag earlier?",
        shortLesson: "What you choose today changes what bad days look like later.",
      },
      "18-20": {
        cardText: "Water damage. Out-of-pocket $90 vs $10 deductible if you took the insured plan.",
        shortLesson: "Insurance pays back exactly when 'I should have' regret would otherwise hit.",
      },
    },
  },
];

// ── Arc 3: Side-Hustle Launch (lifeStage: side-hustle) ───────────────────
const ARC_HUSTLE_LAUNCH: SwipeEvent[] = [
  {
    id: "arc-hustle-c1",
    speaker: "hustle-cousin",
    kind: "swipe",
    lifeStage: "side-hustle",
    icon: "🧁",
    arcId: "hustle-launch",
    arcStep: 1,
    leftBranchKey: "end",
    rightBranchKey: "continue",
    cardText: "You want to launch a baking side-gig. Test with $20 of supplies first, or buy $80 of pro gear?",
    leftLabel: "Pro gear $80",
    rightLabel: "Test with $20",
    leftTone: "spend",
    rightTone: "save",
    leftOutcome: { cash: -50, debt: 20, business: 5, risk: 12, opportunity: -3 },
    rightOutcome: { cash: -20, business: 6, opportunity: 8 },
    leftConsequencePreview: "Cash -50, Debt +20",
    rightConsequencePreview: "Cash -20, Opportunity +8",
    leftAdvisorReaction: "Hm. Beautiful gear. No one to use it for, yet.",
    rightAdvisorReaction: "A small wager to see if the room is even listening. Wise.",
    leftAdvisorReactionMaeve: "Lovely gear. No hands waiting on it, though, yet.",
    rightAdvisorReactionMaeve: "A small seed planted to see if the soil is ready. Wise.",
    shortLesson: "Validate demand cheaply before scaling spend.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Want to sell drawings? Buy a $20 starter kit to try, or $80 of artist supplies first?",
        shortLesson: "Try small first. Buy big only after people want what you make.",
      },
      "18-20": {
        cardText: "Bake-to-order side gig: $20 test batch vs $80 commercial-grade equipment up front?",
        shortLesson: "MVP (Minimum Viable Product) first. Capex after you have validated, repeat customers.",
      },
    },
  },
  {
    id: "arc-hustle-c2",
    speaker: "rival-merchant",
    kind: "swipe",
    lifeStage: "side-hustle",
    icon: "📣",
    arcId: "hustle-launch",
    arcStep: 2,
    requiresBranchKey: "continue",
    leftBranchKey: "end",
    rightBranchKey: "continue",
    cardText: "First batch sold out to friends! Run paid ads next, or post free in local groups?",
    leftLabel: "Paid ads $30",
    rightLabel: "Free posts",
    leftTone: "spend",
    rightTone: "save",
    leftOutcome: { cash: -30, business: 8, opportunity: 5, risk: 5 },
    rightOutcome: { cash: 0, business: 5, opportunity: 8, mood: 3 },
    leftConsequencePreview: "Cash -30, Business +8",
    rightConsequencePreview: "Opportunity +8, Business +5",
    leftAdvisorReaction: "Coin into the bonfire. Bright, brief, occasionally warming.",
    rightAdvisorReaction: "Slower start. We'll know what works before we pay to shout it.",
    leftAdvisorReactionMaeve: "Coin into the bonfire. Bright and brief, sometimes warm.",
    rightAdvisorReactionMaeve: "A slower kindling. We'll see which sparks catch before we feed them.",
    shortLesson: "Don't spend on amplification until your message converts organically.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Your snacks sold out at recess. Make flyers at home or buy posters at the store?",
        shortLesson: "Free ways to spread the word work great when what you sell is good.",
      },
      "18-20": {
        cardText: "First batch sold out. Run $30 in paid ads or post free across local groups?",
        shortLesson: "Validate organic conversion before paying CAC (Customer Acquisition Cost).",
      },
    },
  },
  {
    id: "arc-hustle-c3",
    speaker: "hustle-cousin",
    kind: "swipe",
    lifeStage: "side-hustle",
    icon: "🎂",
    arcId: "hustle-launch",
    arcStep: 3,
    requiresBranchKey: "continue",
    cardText: "Big order: $200, due in 3 days. Take it solo and stress, or split with a friend at half pay?",
    leftLabel: "Solo grind",
    rightLabel: "Split with friend",
    leftTone: "neutral",
    rightTone: "neutral",
    leftOutcome: { cash: 30, business: 8, mood: -10, health: -8 },
    rightOutcome: { cash: 15, business: 12, mood: 6, opportunity: 6 },
    leftConsequencePreview: "Cash +30, Mood -10",
    rightConsequencePreview: "Cash +15, Business +12",
    leftAdvisorReaction: "Coin tonight. The hands will send their bill in a few weeks.",
    rightAdvisorReaction: "A smaller slice today. A wider table tomorrow.",
    leftAdvisorReactionMaeve: "Coin tonight. The body sends its bill in a few weeks, quietly.",
    rightAdvisorReactionMaeve: "A smaller portion today. A wider garden tomorrow.",
    leftDelayed: { afterTurns: 2, delta: { health: -5, business: -3 }, message: "Burnout caught up with you." },
    rightDelayed: { afterTurns: 2, delta: { business: 6 }, message: "Your friend referred two new clients." },
    shortLesson: "A smaller cut of a bigger pie beats overworking yourself solo.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Big lemonade order! Do it alone for all the money, or share with a friend for less?",
        shortLesson: "Sharing work makes work more fun and keeps friends close.",
      },
      "18-20": {
        cardText: "$200 catering order in 72 hours. Solo for full margin or 50/50 split?",
        shortLesson: "Capacity to say yes to the next order is worth giving up margin.",
      },
    },
  },
];

// ── Arc 4: Inflation Wave (lifeStage: macro) ─────────────────────────────
const ARC_INFLATION: SwipeEvent[] = [
  {
    id: "arc-inflation-c1",
    speaker: "rival-merchant",
    kind: "swipe",
    lifeStage: "macro",
    icon: "📈",
    arcId: "inflation-wave",
    arcStep: 1,
    leftBranchKey: "end",
    rightBranchKey: "continue",
    cardText: "Prices are climbing on basics. Ignore the noise, or sit down and trim your budget today?",
    leftLabel: "Ignore it",
    rightLabel: "Trim budget",
    leftTone: "neutral",
    rightTone: "save",
    leftOutcome: { cash: 2, mood: 3, savings: -5, risk: 8 },
    rightOutcome: { cash: -2, mood: -3, savings: 6, opportunity: 4 },
    leftConsequencePreview: "Risk +8, Savings -5",
    rightConsequencePreview: "Savings +6, Opportunity +4",
    leftAdvisorReaction: "Hope is lovely. It does not, however, balance a ledger.",
    rightAdvisorReaction: "A small trim now. Saves a hard chop later, in my experience.",
    leftAdvisorReactionMaeve: "Hope is lovely. It does not, however, balance the weight.",
    rightAdvisorReactionMaeve: "A small trim with the breeze. Saves a hard cut in the storm.",
    shortLesson: "Inflation is best fought with planning, not panic.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Snacks cost more this month. Ignore it, or write down what you'll skip this week?",
        shortLesson: "When prices rise, a small plan beats a big surprise.",
      },
      "18-20": {
        cardText: "Headline CPI (Consumer Price Index) is up. Hand-wave it, or do a 30-min budget pass tonight?",
        shortLesson: "Budget revisions during inflation are a high-leverage hour of work.",
      },
    },
  },
  {
    id: "arc-inflation-c2",
    speaker: "rival-merchant",
    kind: "swipe",
    lifeStage: "macro",
    icon: "🛒",
    arcId: "inflation-wave",
    arcStep: 2,
    requiresBranchKey: "continue",
    leftBranchKey: "continue",
    rightBranchKey: "continue",
    cardText: "Bulk-buy non-perishables now while still cheaper, or stay liquid and shop weekly?",
    leftLabel: "Bulk buy",
    rightLabel: "Stay liquid",
    leftTone: "spend",
    rightTone: "save",
    leftOutcome: { cash: -25, savings: 8, opportunity: 5, risk: 3 },
    rightOutcome: { cash: 5, savings: -3, mood: 2, opportunity: -3 },
    leftConsequencePreview: "Cash -25, Savings +8",
    rightConsequencePreview: "Cash +5, Savings -3",
    leftAdvisorReaction: "A fine hedge — provided we'd have eaten it all anyway.",
    rightAdvisorReaction: "Coin in the purse keeps its options. That has its own quiet worth.",
    leftAdvisorReactionMaeve: "A fine shelter — so long as the harvest would have been used either way.",
    rightAdvisorReactionMaeve: "Coin in hand keeps its choices open. That has its own quiet warmth.",
    leftDelayed: { afterTurns: 4, delta: { savings: 5 }, message: "Bulk buy paid back as prices kept rising." },
    rightDelayed: { afterTurns: 4, delta: { cash: -5 }, message: "Weekly shop got slowly more expensive." },
    shortLesson: "Lock in tomorrow's price only on what you definitely use today.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Bulk pack of your favorite cereal is on sale. Buy two boxes now or one each week?",
        shortLesson: "Buying ahead can save money — only on things you'll really eat.",
      },
      "18-20": {
        cardText: "Stockpile non-perishables now or stay liquid for changing needs?",
        shortLesson: "Inventory is locked-in capital. Buy ahead only on guaranteed-use items.",
      },
    },
  },
  {
    id: "arc-inflation-c3",
    speaker: "wise-grandma",
    kind: "swipe",
    lifeStage: "macro",
    icon: "🌾",
    arcId: "inflation-wave",
    arcStep: 3,
    requiresBranchKey: "continue",
    cardText: "Six months later: those who planned ride out the wave. Do you keep the new habits or drift back?",
    leftLabel: "Drift back",
    rightLabel: "Keep habits",
    leftTone: "spend",
    rightTone: "save",
    leftOutcome: { cash: 5, savings: -8, mood: 3, opportunity: -5, risk: 6 },
    rightOutcome: { cash: -2, savings: 8, mood: 5, opportunity: 8 },
    leftConsequencePreview: "Savings -8, Risk +6",
    rightConsequencePreview: "Savings +8, Opportunity +8",
    leftAdvisorReaction: "Habits drift back. The next storm rarely sends notice.",
    rightAdvisorReaction: "What we built in the lean months tends to outlast the fat ones.",
    leftAdvisorReactionMaeve: "Habits drift back like leaves. The next wind rarely warns first.",
    rightAdvisorReactionMaeve: "What we wove in the lean months tends to outlast the easier ones.",
    shortLesson: "The habits you keep after the storm are the ones that build wealth.",
    xpReward: xp,
    coinReward: coin,
    ageBandOverrides: {
      "10-13": {
        cardText: "Snack prices calmed down. Go back to old habits or keep saving like before?",
        shortLesson: "The best habits are the ones you keep when you don't have to.",
      },
      "18-20": {
        cardText: "Inflation moderated. Revert to pre-shock spending or institutionalize the new budget?",
        shortLesson: "Crisis-forged habits compound when you keep them past the crisis.",
      },
    },
  },
];

// ─── Public pool ────────────────────────────────────────────────────────────

// Revision 19: ages 18–20 read the plain-language version of every card (PLAIN_1820).
function withPlain1820(e: SwipeEvent): SwipeEvent {
  const plain = PLAIN_1820[e.id];
  if (!plain) return e;
  return {
    ...e,
    ageBandOverrides: {
      ...e.ageBandOverrides,
      "18-20": { ...e.ageBandOverrides?.["18-20"], ...plain },
    },
  };
}

export const SWIPE_EVENTS: SwipeEvent[] = [
  ...STANDALONE_EVENTS,
  ...ARC_FIRST_JOB,
  ...ARC_PHONE,
  ...ARC_HUSTLE_LAUNCH,
  ...ARC_INFLATION,
].map(withPlain1820);

export const ARC_IDS = ["first-job", "phone-plan", "hustle-launch", "inflation-wave"] as const;
export type ArcId = (typeof ARC_IDS)[number];

/** Lookup helpers used by the engine. */
export function getSwipeEventById(id: string): SwipeEvent | undefined {
  return SWIPE_EVENTS.find((e) => e.id === id);
}

export function getArcCard(arcId: string, step: 1 | 2 | 3, branchKey?: string): SwipeEvent | undefined {
  return SWIPE_EVENTS.find(
    (e) =>
      e.arcId === arcId &&
      e.arcStep === step &&
      (step === 1 || !e.requiresBranchKey || e.requiresBranchKey === branchKey),
  );
}

/** All arc-card events, used for reachability checks. */
export function getArcEvents(arcId: string): SwipeEvent[] {
  return SWIPE_EVENTS.filter((e) => e.arcId === arcId);
}

/** All standalone (non-arc) cards. */
export function getStandaloneEvents(): SwipeEvent[] {
  return SWIPE_EVENTS.filter((e) => !e.arcId);
}

/** All arc-step-1 cards (entry points). */
export function getArcEntryCards(): SwipeEvent[] {
  return SWIPE_EVENTS.filter((e) => e.arcId && e.arcStep === 1);
}

/**
 * Pick the next swipe card for the simulator main loop.
 *
 * Pool selection rules (in order):
 *   1. 25% chance to start a new arc when nothing's in progress, preferring
 *      arc entries the player has never seen.
 *   2. Otherwise pick a standalone card with a tiered preference that
 *      mirrors the age-aware Main Story picker:
 *        a. unseen AND not-recent  (best — brand-new content)
 *        b. unseen                 (never seen, even if recently shown)
 *        c. not-recent             (seen before, but not in the recent window)
 *        d. any allowed card       (pool exhausted — graceful repeat)
 *      This guarantees the player works through the whole deck before any
 *      card repeats, instead of random-picking among the not-recent cards
 *      (which let already-seen cards resurface long before the pool ran out).
 *
 * `seenIds` is the lifetime set of card IDs the player has decided on;
 * `recentIds` is the short sliding window (last few) that prevents
 * back-to-back repeats. Both filters always respect the pool gate.
 *
 * v3 Task B — `unlockedPoolIds`: when a card declares `poolId`, it's only
 * eligible if that pool is unlocked by an owned building tier. Cards with
 * no `poolId` are always eligible (the default deck). Today no cards
 * declare `poolId`, so the filter is a no-op until content backfill — the
 * machinery is in place so building purchases immediately expand the deck
 * when pool-tagged content lands.
 */
export function pickNextSwipeEvent(
  recentIds: string[],
  unlockedPoolIds?: ReadonlySet<string>,
  seenIds?: readonly string[],
): SwipeEvent {
  const recent = new Set(recentIds);
  const seen = new Set(seenIds ?? []);
  const inAllowedPool = (e: SwipeEvent): boolean => {
    if (!e.poolId) return true;
    return unlockedPoolIds?.has(e.poolId) ?? false;
  };
  // Tiered selection within a pool of cards (already pool-gated):
  //   unseen+fresh → unseen → fresh → any. Returns null when empty.
  const pickTiered = (pool: SwipeEvent[]): SwipeEvent | null => {
    const allowed = pool.filter(inAllowedPool);
    if (allowed.length === 0) return null;
    const unseenAndFresh = allowed.filter((e) => !seen.has(e.id) && !recent.has(e.id));
    const unseen = allowed.filter((e) => !seen.has(e.id));
    const fresh = allowed.filter((e) => !recent.has(e.id));
    const tier =
      unseenAndFresh.length > 0 ? unseenAndFresh
        : unseen.length > 0 ? unseen
        : fresh.length > 0 ? fresh
        : allowed;
    return tier[Math.floor(Math.random() * tier.length)];
  };

  // 25% chance to start a new arc when nothing's in progress.
  if (Math.random() < 0.25) {
    const arcPick = pickTiered(getArcEntryCards());
    if (arcPick) return arcPick;
  }
  const standalonePick = pickTiered(getStandaloneEvents());
  if (standalonePick) return standalonePick;
  // Last-resort fallback: any standalone card, ignoring the pool gate
  // (should be unreachable in practice — there's always an ungated card).
  const all = getStandaloneEvents();
  return all[Math.floor(Math.random() * all.length)];
}

/**
 * Legacy single-event lookup retained for back-compat with any old call site.
 * Phase 1 main loop uses pickNextSwipeEvent instead.
 */
export function getSwipeEventForTurn(_turnType: string): SwipeEvent | null {
  void _turnType;
  return pickNextSwipeEvent([]);
}
