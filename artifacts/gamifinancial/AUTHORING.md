# GamiFynancial — Content Authoring Guide

For writers, designers, and contributors adding swipe cards, quests, advisors,
boss content, tutorial copy, headlines, or any other player-facing string.

> **Golden rule:** if a string is read by a player, it must pass the content
> linter. Run it before opening a PR:
>
> ```bash
> pnpm --filter @workspace/gamifinancial run typecheck
> ```
>
> Typecheck includes `lint:content`. A clean run looks like:
> `✓ Content lint passed — no findings.`

---

## 1. The five hard rules (non-negotiable)

These come from `src/config/designRules.ts` and apply everywhere:

1. **No blind purchases.** No box, pack, scroll, or chest may be bought with
   real money or premium currency. All rewards are earned through gameplay.
2. **Visible guaranteed minimum.** Every reveal shows its floor value BEFORE
   the player opens it (e.g. "duplicates auto-convert to 25 coins").
3. **No rarity tier language.** Never use *rare*, *epic*, *legendary*,
   *mythic*, *exotic*, *ultra-rare*. Use neutral framing like
   "Advisor #4 of 12".
4. **No duplicate punishment.** Duplicates auto-convert to coins/XP with a
   clear in-UI message.
5. **Reveal animations ≤ 2.0s.** Hard cap. No build-up loops, no near-miss
   animations, no escalating sound design.

Audience is **ages 10–20**. Tone is youth-safe, educational, non-political,
non-graphic. Avoid get-rich-quick framing.

---

## 2. Required age-band variants

Every authored event, quest, building, advisor, cosmetic, headline, taunt, or
tutorial card MUST have all three age-band variants:

| Band       | Range  | Voice                                          |
| ---------- | ------ | ---------------------------------------------- |
| `10-13`    | Explorer | Simple words, concrete examples, playful     |
| `14-17`    | Builder  | Teen-relatable, slightly aspirational         |
| `18-20`    | Analyst  | Adult-onramp, real-world stakes, drier voice  |

The linter fails if any band is missing.

```ts
description: {
  "10-13": "...",
  "14-17": "...",
  "18-20": "...",
}
```

---

## 3. Vocabulary — canonical terms

The financial lexicon (`src/config/financialLexicon.ts`) defines two tables:

### 3a. CANONICAL_TERMS

Maps banned synonyms → required canonical term. Examples:

| Don't write          | Write instead     |
| -------------------- | ----------------- |
| "money out"          | "expense"         |
| "outflow"            | "expense"         |
| "money in"           | "income"          |
| (see file for full list)                 |

> The verb **"spend"** is fine. Only the noun phrases above are banned.

### 3b. ACRONYMS_REQUIRING_EXPANSION

On **first appearance** in any card/quest/lesson, acronyms must be paired with
their full parenthetical form:

| Acronym | First-appearance form                  |
| ------- | -------------------------------------- |
| APR     | `APR (Annual Percentage Rate)`         |
| ETF     | `ETF (Exchange-Traded Fund)`           |
| DCA     | `DCA (Dollar-Cost Averaging)`          |

Proper nouns (character names, boss names, advisor names) are exempt.

### 3c. Adding a new canonical term

Edit `src/config/financialLexicon.ts`, add an entry to `CANONICAL_TERMS` with
the banned phrase (lowercase) as the key and the canonical replacement as the
value. Lint passes immediately on next run.

---

## 4. Banned phrases

In addition to the tier words above, **`"why this matters in real life"`** is
banned from any swipe card pre-choice copy. (We learned during v1 that this
phrase reads as preachy and breaks the Reigns-style flow.) Educational payoff
belongs in the Consequence screen, not before the choice.

---

## 5. Swipe card hard caps

From `designRules.ts`:

- **Prompt:** ≤ `SWIPE_PROMPT_MAX_CHARS` (160) characters.
- **Choice label:** ≤ `SWIPE_CHOICE_LABEL_MAX_WORDS` (4) words.
  Emoji glyphs don't count — `🪙 Save up` is 2 words, not 3.

Choice buttons take an `ActionTone` (see §6) that picks the color and emoji
prefix for you. Never hardcode `bg-rose-` / `bg-emerald-` on a choice button.

---

## 6. Semantic color tones for choices

Every choice button is styled by *what the action means*, not where it sits on
screen. Tones live in `ACTION_TONE` (`designRules.ts`):

| Tone      | Family                | When to use                              |
| --------- | --------------------- | ---------------------------------------- |
| `save`    | emerald               | Saving cash                              |
| `invest`  | teal                  | Buying assets, compounding moves         |
| `spend`   | amber                 | Routine purchase, money going out        |
| `buy`     | amber                 | One-off purchases                        |
| `borrow`  | rose                  | Taking on debt                           |
| `danger`  | red                   | High-risk / actively harmful choice      |
| `neutral` | white/slate           | No strong financial signal               |

Set `leftTone` / `rightTone` on swipe events and `tone` on quest options.

---

## 7. Tutorial cards (`tutorial-*` IDs)

- Prefix all tutorial card IDs with `tutorial-`. The engine filters these out
  of `seenEventIds`, news scrolls, Coin Catcher cadence, and strategy scoring
  so the tutorial does not pollute live cadence.
- Tutorial cards still need all 3 age bands and obey every rule above.

---

## 8. Building roster (Kingdom Upgrade Layer)

Buildings live in `src/data/kingdomBuildings.ts`. Per-building rules enforced
by the linter:

- **Cost monotonicity:** `tiers[].cost` must be **strictly increasing**
  (T1 < T2 < T3).
- **Unlock-level monotonicity:** `tiers[].unlockLevel` must be
  **non-decreasing** (T1 ≤ T2 ≤ T3).
- **All 3 age bands** required in `name`, `description.*`, and
  `tiers[].preview.*`.
- **No tier words** in any string.

Perks (`BuildingPerk` discriminated union) drive behavior — keep numeric perks
small per the `MAX_ADVISOR_BUFF_FRACTION` (±3%) philosophy. No combo should
dominate.

---

## 9. Advisor / cosmetic / news content

| Source                | File                              | Notes                                  |
| --------------------- | --------------------------------- | -------------------------------------- |
| Advisor cards         | `src/data/advisors.ts`            | 12 advisors. Principles per age band.  |
| Cosmetic items        | `src/data/cosmetics.ts`           | 21 items × 4 slots. Zero stat impact.  |
| News headlines        | `src/data/economicConditions.ts`  | Per-band pools. Avoid politics.        |
| Royal Advisor voice   | `src/data/royalAdvisor.ts`        | Magnus — warm, dry, observational.     |
| Boss content          | `src/data/{boss}Data.ts`          | Magnus-narrated; age bands required.   |

---

## 10. Royal Advisor (Magnus) voice rules

Magnus is the primary narrator. When writing his reactions and lines:

- **Observational, not instructional.** Past-tense observation
  ("You picked savings — the kingdom's vault grew a little fuller")
  beats future-tense lecture ("You should always save").
- **Warm, dry, faintly amused.** Never preachy. Never use *should* or
  *shouldn't*.
- **Plain English over jargon.** When you must use a financial term, lean on
  the canonical-term table in §3.

---

## 11. Cameo NPCs

Cameo speakers (FOMO Friend, Wise Grandma, Hustle Cousin, The Boss, Rival
Merchant) live in `src/data/characters.ts` with `isCameo: true`. When a swipe
card has a cameo speaker, set the card's optional `speaker` field — the UI
renders the chip automatically.

---

## 12. Workflow before you ship

1. Add or edit content in the relevant `src/data/*.ts` file.
2. Run `pnpm --filter @workspace/gamifinancial run typecheck` from repo root.
   This runs TypeScript + content lint together.
3. Fix every finding. Each finding lists `source`, `id`, `rule`, and a
   `message` that tells you exactly what's wrong.
4. (Optional) `pnpm --filter @workspace/gamifinancial run coverage:content`
   to see authoring placeholder coverage.
5. Open PR. Reference the five hard rules in §1 if your change touches any
   reward / reveal surface.

---

## 13. Cheat sheet

```
✅ All 3 age bands present
✅ ≤ 160 chars in swipe prompt
✅ ≤ 4 words in choice label (emoji free)
✅ Acronyms expanded on first use
✅ Choice tone matches the financial action
✅ No tier words (rare/epic/legendary/mythic/exotic)
✅ No "why this matters in real life" pre-choice
✅ Magnus is observational, not instructional
✅ Duplicate reward path is visible BEFORE the open
✅ pnpm --filter @workspace/gamifinancial run typecheck is green
```

---

*Source of truth for all rules: `src/config/designRules.ts`,
`src/config/financialLexicon.ts`, and `src/services/contentLinter.ts`. The
linter is the law — this guide is the friendly translation.*
