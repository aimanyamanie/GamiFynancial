# GamiFynancial — Content Authoring Guide

This guide is the human-readable companion to the content linter
(`src/services/contentLinter.ts`). The linter will reject violations at
build time; this document explains *why* each rule exists and *how* to
write content that passes on the first try.

If you change a rule here, update the corresponding constant in
`src/config/financialLexicon.ts` or `src/config/designRules.ts` so the
linter and the guide stay in sync.

---

## 1. ActionTone tags (choice buttons)

Every swipe-card choice and quest option button is styled by what the
action **means**, not where it sits on screen. The tag drives color,
emoji prefix, and focus ring globally — never hardcode `bg-rose-*` or
`bg-emerald-*` on a button.

| Tag       | Use when the choice…                                          | Palette  | Prefix |
|-----------|---------------------------------------------------------------|----------|--------|
| `save`    | Sets money aside (savings account, emergency fund, HYSA)      | emerald  | 🪙     |
| `invest`  | Puts money into appreciating assets (ETFs, stocks, index)     | teal     | 🪙     |
| `spend`   | Money goes out for consumption (groceries, subscription)      | amber    | 🛒     |
| `buy`     | Money goes out for a discrete purchase (phone, ticket)        | amber    | 🛒     |
| `borrow`  | Creates debt (credit card swipe, loan, "buy on credit")       | rose     | 💳     |
| `danger`  | High-risk or harmful (scam, gambling, predatory APR)          | red      | ⚠️     |
| `neutral` | No strong financial signal (ask a friend, wait, do research)  | white    | —      |

Rules of thumb:
- "Save up for it" → `save`, never `neutral`.
- "Tap to pay with credit card" → `borrow`, even if the player thinks
  of it as buying.
- "Decline the offer" with no money movement → `neutral`.
- "Put it all on one stock" → `danger`, not `invest` — the danger comes
  from concentration risk, and the palette should warn.

---

## 2. CANONICAL_TERMS — banned synonyms

Source of truth: `CANONICAL_TERMS` in
`src/config/financialLexicon.ts`. The linter does case-insensitive
whole-phrase matching across every user-facing string.

| Don't write       | Write instead    | Why                                       |
|-------------------|------------------|-------------------------------------------|
| `money out`       | `expense`        | Keep noun forms consistent in lessons     |
| `outflow`         | `expense`        | Same reason; "outflow" reads like jargon  |
| `finance it now`  | `buy on credit`  | "Finance" is a marketing euphemism for debt |

Important nuance:
- The verb **"spend"** is NOT banned. Only the noun phrases above are.
  "Spend $20 on lunch" is fine; "Track your money out" is not.
- Add new entries with the **lowercase** banned phrase as the key.

---

## 3. ACRONYMS_REQUIRING_EXPANSION

Source of truth: `ACRONYMS_REQUIRING_EXPANSION` in
`financialLexicon.ts`. Each acronym must appear with its full form in
parentheses on **first use within each individual string** (per card,
per quest, per lesson).

Currently enforced:

| Acronym | Expansion                       |
|---------|---------------------------------|
| `APR`   | Annual Percentage Rate          |
| `HYSA`  | High-Yield Savings Account      |
| `CPI`   | Consumer Price Index            |
| `ETF`   | Exchange-Traded Fund            |
| `CAC`   | Customer Acquisition Cost       |
| `MVP`   | Minimum Viable Product          |

First-use format (compliant):

> "Your 22% APR (Annual Percentage Rate) credit card just hit a late fee."

After first use within the same string, the bare acronym is fine:

> "…that APR will compound until you clear the balance."

Proper-noun exceptions: character, boss, and advisor names are exempt
automatically via `buildProperNounExemptions`. If you add a new
character whose name contains an acronym-shaped token, add the name to
the data file the linter reads — do not edit the acronym list.

---

## 4. Avatar description template

Source of truth: `AVATARS` in `src/data/avatars.ts`.

Three-part structure, **≤ 35 words total**:

1. One sentence on personality / approach.
2. One sentence on preference / loved tools.
3. The XP-fairness sentence, **verbatim**:
   `Earns the same XP as every other avatar.`

The linter looks for the case-insensitive substring `same xp`, so the
fairness sentence must be present or the file fails to build.

Compliant example:

> "Conjures long-term wealth out of everyday choices. Loves saving
> plans, compound charts, and quiet patience. Earns the same XP as
> every other avatar."

Avatars are **cosmetic only** — never describe one as "stronger",
"luckier", or implying any gameplay edge.

---

## 5. Age-band writing guidelines

Every authored card / quest / lesson must ship variants for all three
age bands (`REQUIRED_AGE_BANDS` in `designRules.ts`).

### Explorer (10–13) — "Junior Money Maker"
- **Vocabulary ceiling**: everyday English. Words a 5th-grader would
  read in class.
- **Scenarios**: allowance, lunch money, saving for a game, lemonade
  stand, birthday cash.
- **Avoid**: APR, ETF, NPV, basis points, compounding *math* (the
  *idea* is fine: "money makes more money over time").
- **Numbers**: round dollars, no decimals beyond cents.

### Builder (14–17) — "Teen Finance Pro"
- **Vocabulary ceiling**: high-school econ class. Introduce acronyms
  with their expansion on first use.
- **Scenarios**: part-time job, first debit card, phone plan, college
  savings, side hustle, first investment app.
- **OK to use**: APR, HYSA, ETF, credit score, interest, inflation.
- **Avoid**: tax-advantaged account jargon (IRA, 401k specifics),
  options trading, CAPM.

### Analyst (18–20) — "Young Money Master"
- **Vocabulary ceiling**: intro college finance / personal finance
  book. Full acronyms with expansion on first use; ratios are fair
  game.
- **Scenarios**: rent vs buy, student loans, first salary, 401k match,
  index investing, starting a business, CPI/inflation hedging.
- **OK to use**: NPV, IRR, Sharpe ratio, expense ratio, diversification
  math, debt-to-income.
- **Still avoid**: derivatives detail, day-trading tactics, anything
  that reads as financial *advice* rather than education.

### Universal rules (all bands)
- **No tier language** — see `BANNED_TIER_WORDS` in `designRules.ts`.
  No "rare / epic / legendary / mythic" anywhere, even in flavor text.
- **No moralizing** — the Royal Advisor (Magnus) *observes*, never
  lectures. Past-tense observation beats future-tense instruction. Say
  "the card carried a 24% APR" not "you should never carry a balance".
- **No politics, no graphic content, no shaming.**
- **Same length budgets across bands** — don't write a 30-word Explorer
  card and a 90-word Analyst card for the same swipe. Keep prompts
  under `SWIPE_PROMPT_MAX_CHARS` (160) and choice labels under
  `SWIPE_CHOICE_LABEL_MAX_WORDS` (4 words, emoji free).

---

## 6. Before you commit

Run the linter locally:

```
pnpm --filter @workspace/gamifinancial run lint:content
```

Coverage report (which strings the linter scanned):

```
pnpm --filter @workspace/gamifinancial run coverage:content
```

The linter is also gated inside `typecheck`, so CI will block a merge
on any violation listed above.
