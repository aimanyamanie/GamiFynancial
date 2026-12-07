/**
 * Financial Lexicon — canonical vocabulary for GamiFynancial content.
 * ============================================================================
 *
 * 📖 Authors: read `docs/content-authoring.md` (at the artifact root) for the
 *    full human-readable guide — ActionTone tag meanings, banned synonyms with
 *    examples, acronym first-use format, the avatar description template, and
 *    age-band vocabulary ceilings. The tables below are the machine-readable
 *    source of truth that the content linter enforces.
 *
 * This module defines two authoritative tables:
 *
 *   CANONICAL_TERMS   — maps banned synonym phrases → the canonical term that
 *                        must be used in their place. The content linter scans
 *                        every user-facing string in the game and fails on any
 *                        entry in this map.
 *
 *   ACRONYMS_REQUIRING_EXPANSION — acronyms that must be accompanied by their
 *                        full parenthetical form on first appearance in any
 *                        card, quest, or lesson string. E.g. "APR (Annual
 *                        Percentage Rate)".
 *
 * IMPORTANT constraints (enforced by linter, not here):
 *   • The `expense` entry bans only the noun phrases "money out" and
 *     "outflow". It does NOT ban the verb "spend" — that word is used
 *     everywhere in content and banning it would cause false positives.
 *   • Proper-noun tokens (character names, boss names, advisor names)
 *     are exempt from the acronym-expansion rule. Build the exemption
 *     set via `buildProperNounExemptions` before running the check.
 *
 * ─── How to add a new canonical term ────────────────────────────────────────
 *   Add an entry to `CANONICAL_TERMS` with the key being the *banned* phrase
 *   (lowercase) and the value being the canonical replacement. The linter
 *   does case-insensitive matching.
 * ============================================================================
 */

/**
 * Maps a banned synonym phrase (lowercase key) → the canonical term.
 * The content linter does case-insensitive whole-phrase matching across
 * every user-facing string in swipe cards, quests, lessons, and advisor copy.
 */
export const CANONICAL_TERMS: Readonly<Record<string, string>> = {
  // expense vocabulary — bans noun forms only, NOT the verb "spend"
  "money out": "expense",
  "outflow": "expense",

  // credit / debt vocabulary — unify around "buy on credit"
  "finance it now": "buy on credit",
} as const;

/**
 * Acronyms that must be expanded with their full form in parentheses on
 * first appearance within each individual card or quest string.
 *
 * Example of compliant use:
 *   "Your 22% APR (Annual Percentage Rate) credit card..."
 *   "A HYSA (High-Yield Savings Account) earns more..."
 *
 * Proper-noun tokens from `buildProperNounExemptions` are automatically
 * excluded — add new characters/bosses/advisors there, not here.
 */
export const ACRONYMS_REQUIRING_EXPANSION: ReadonlyMap<string, string> = new Map([
  ["APR",  "Annual Percentage Rate"],
  ["HYSA", "High-Yield Savings Account"],
  ["CPI",  "Consumer Price Index"],
  ["ETF",  "Exchange-Traded Fund"],
  ["CAC",  "Customer Acquisition Cost"],
  ["MVP",  "Minimum Viable Product"],
]);

/**
 * Build the set of proper-noun tokens that are exempt from the acronym-
 * expansion rule.
 *
 * Call this at the top of each lint run. Pass a flat list of names taken
 * from game data (character names, boss display names, advisor names, etc.)
 * — the function tokenises each name into individual words and returns them
 * all in a single `Set<string>` for O(1) lookup.
 *
 * This is a **pure function with no imports from data files**. The linter is
 * responsible for supplying the names; this function is responsible for the
 * tokenisation logic only.
 *
 * @param names - Flat array of proper-noun strings (e.g. ["Wise Grandma",
 *   "Debt Dragon", "Compound Carl", "Budget Beatrice"]).
 * @returns A `Set` of all individual word tokens extracted from the names,
 *   normalised to uppercase so they match acronym checks.
 */
export function buildProperNounExemptions(names: string[]): Set<string> {
  const tokens = new Set<string>();
  for (const name of names) {
    for (const word of name.trim().split(/\s+/)) {
      const upper = word.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (upper.length > 0) tokens.add(upper);
    }
  }
  return tokens;
}
