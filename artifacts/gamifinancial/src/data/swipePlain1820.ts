// Revision 19 (December 6, 2026): plain-language rewrite of all 29 Main Story cards for
// ages 18–20. Sponsor feedback (November 30): "explain it in a fun, intuitive, relatable
// manner, no filler words". The old 18–20 text used jargon such as "discretionary spend",
// "CPI print", "capex", "CAC" and "net-30", and some card questions did not match their
// buttons. Each entry replaces the 18–20 card text, lesson and (where needed) button labels.
// Stat outcomes are unchanged. Other age bands keep their own text.

export type PlainCard = {
  cardText: string;
  shortLesson: string;
  leftLabel?: string;
  rightLabel?: string;
};

export const PLAIN_1820: Record<string, PlainCard> = {
  "swipe-school-allowance-cut": {
    cardText: "Your part-time hours got cut, so money is tight this month. Cut back on snacks and fun, or use your savings?",
    shortLesson: "When income drops, cut back on wants before you dip into savings.",
    leftLabel: "Cut back",
  },
  "swipe-school-lunch-loan": {
    cardText: "Your roommate is short on lunch money and asks to borrow $5. They've forgotten to pay you back before.",
    shortLesson: "Only lend what you're OK never getting back. Think of it as a gift.",
    leftLabel: "Lend $5",
    rightLabel: "Share your food",
  },
  "swipe-school-fair-fee": {
    cardText: "A regional competition costs $20 to enter. You could win prize money and add it to your portfolio. Enter?",
    shortLesson: "Spending on skills and opportunities often pays off more than spending on stuff.",
    rightLabel: "Pay $20",
  },
  "swipe-school-streaming-sub": {
    cardText: "A $7-a-month subscription is about to renew, but you barely use it. Cancel it or keep it?",
    shortLesson: "Small monthly costs add up: $7 a month is $84 a year.",
    rightLabel: "Keep it",
  },
  "swipe-job-tip-share": {
    cardText: "After a busy night, the way tips were shared at work feels unfair. Accept it, or raise it with your manager?",
    shortLesson: "Pick your battles at work. Raise problems calmly, at the right time.",
    leftLabel: "Accept it",
    rightLabel: "Talk to manager",
  },
  "swipe-job-paycheck-day": {
    cardText: "Payday! Your friends want an $80 group dinner. Save most of your pay, or go all in?",
    shortLesson: "Move money to savings on payday first. Then spend the rest guilt-free.",
    rightLabel: "Go all in",
  },
  "swipe-job-uniform": {
    cardText: "You need a work uniform: a $10 cheap set, or a $40 set that lasts a whole year. Which one?",
    shortLesson: "For things you use a lot, compare the cost per use, not just the price tag.",
  },
  "swipe-college-textbook": {
    cardText: "A textbook costs $180 new. Or borrow the library copy and buy a $30 used one. Money is tight this semester.",
    shortLesson: "For a one-semester class, borrow or buy used. Only buy new what you'll keep.",
    leftLabel: "Library + used",
  },
  "swipe-college-meal-prep": {
    cardText: "Busy week ahead: spend $20 cooking your own meals, or $55 on takeout?",
    shortLesson: "Small weekly habits add up: $35 a week is $1,820 a year.",
    rightLabel: "Cook at home",
  },
  "swipe-hustle-rate-raise": {
    cardText: "Your tutoring is fully booked at $25 an hour. Raise it to $32 and maybe lose a student?",
    shortLesson: "If you're always fully booked, you can probably charge more.",
    leftLabel: "Keep $25",
    rightLabel: "Raise to $32",
  },
  "swipe-hustle-late-client": {
    cardText: "A client hasn't paid your last 3 invoices. Keep working for them, or pause until they pay?",
    shortLesson: "Agree on payment terms up front, and pause work when a client stops paying.",
  },
  "swipe-hustle-equipment": {
    cardText: "You want a $120 mic for your gig work. Save up for it first, or buy it now on credit?",
    shortLesson: "Only borrow if it earns you more than it costs. Otherwise, save up first.",
    leftLabel: "Save up first",
  },
  "swipe-family-gift-split": {
    cardText: "Your siblings are each chipping in $30 for Mom's birthday. Pay your share, or sit this one out?",
    shortLesson: "Birthdays and holidays come every year. Plan for them in your budget.",
    leftLabel: "Sit it out",
  },
  "swipe-family-cousin-loan": {
    cardText: "Your cousin wants a $50 loan to start a juice stand. Their last two ideas didn't work out.",
    shortLesson: "Only lend family what you could give away. Write it down, and stay friendly either way.",
    leftLabel: "Say no kindly",
  },
  "swipe-macro-shop-closing": {
    cardText: "A store is closing and everything is 60% off. Stock up, or stick to your plan?",
    shortLesson: "A discount only saves you money if you needed the item anyway.",
  },
  "swipe-macro-inflation-news": {
    cardText: "Prices are rising fast. Put some spare cash in an index fund (a mix of many stocks), or keep it as cash?",
    shortLesson: "Over many years, money in a broad index fund has usually grown more than cash.",
    leftLabel: "Keep cash",
  },
  "swipe-biz-refund-request": {
    cardText: "A customer wants a refund after your policy's deadline. Say no, or refund them anyway?",
    shortLesson: "A happy customer who comes back is often worth more than one refund.",
    leftLabel: "Say no",
  },
  "arc-first-job-c1": {
    cardText: "Your first paycheck just landed. Spend it freely, or set up an automatic 20% transfer to savings?",
    shortLesson: "Automatic saving works better than willpower.",
    leftLabel: "Spend it",
    rightLabel: "Auto-save 20%",
  },
  "arc-first-job-c2": {
    cardText: "Your $40 bus pass needs renewing. Pay for it from your savings, or from this paycheck?",
    shortLesson: "Pay regular bills from your income. Keep savings for surprises.",
    leftLabel: "Use savings",
    rightLabel: "Use paycheck",
  },
  "arc-first-job-c3": {
    cardText: "Surprise $80 dentist bill. You have $90 in your emergency fund. Use it, or borrow the money?",
    shortLesson: "This is what savings are for. Use them, then refill them, instead of paying interest.",
  },
  "arc-phone-c1": {
    cardText: "Your phone is dying. Grab the first deal at a store today, or spend an evening comparing plans online?",
    shortLesson: "Stores count on you not doing your homework. A little research saves money.",
  },
  "arc-phone-c2": {
    cardText: "A $25 prepaid plan with no protection, or a $40 plan with insurance. Which risk do you take?",
    shortLesson: "Insurance is worth it when losing the item would force you to borrow.",
  },
  "arc-phone-c3": {
    cardText: "Your phone got water damage. The repair is $90, or $10 if you chose the insured plan.",
    shortLesson: "Insurance pays off exactly when something goes wrong.",
  },
  "arc-hustle-c1": {
    cardText: "You're starting a bake-to-order side gig. Buy $80 of pro equipment first, or test with a $20 batch?",
    shortLesson: "Test your idea cheaply first. Buy big equipment once you have repeat customers.",
  },
  "arc-hustle-c2": {
    cardText: "Your first batch sold out! Spend $30 on online ads, or post for free in local groups?",
    shortLesson: "Try free ways to find customers first. Pay for ads once you know what works.",
  },
  "arc-hustle-c3": {
    cardText: "A $200 catering order is due in 3 days. Do it alone and keep all the money, or split it 50/50 with a friend?",
    shortLesson: "Getting help lets you say yes to the next order, even if you earn less this time.",
    leftLabel: "Do it alone",
  },
  "arc-inflation-c1": {
    cardText: "Prices are going up. Ignore it, or spend 30 minutes tonight updating your budget?",
    shortLesson: "When prices rise, 30 minutes on your budget can save you a lot.",
    rightLabel: "Update budget",
  },
  "arc-inflation-c2": {
    cardText: "Prices keep rising. Stock up on food that won't spoil now, or keep your cash flexible?",
    shortLesson: "Money spent on stockpiles is locked up. Only buy ahead what you're sure to use.",
    leftLabel: "Stock up",
    rightLabel: "Stay flexible",
  },
  "arc-inflation-c3": {
    cardText: "Prices have calmed down. Go back to your old spending, or keep your new budget habits?",
    shortLesson: "Good habits from tough times keep paying off if you stick with them.",
    leftLabel: "Go back",
  },
};
