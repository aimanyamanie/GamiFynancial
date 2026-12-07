/**
 * Content linter — pure functions that validate authored event content
 * against the Phase 0 hard rules. Importable from a CLI runner (Node) or
 * from a developer-facing in-app debug screen.
 *
 * Checks performed (per Phase 0 acceptance criteria):
 *   • Swipe event prompts ≤ SWIPE_PROMPT_MAX_CHARS
 *   • Swipe choice labels ≤ SWIPE_CHOICE_LABEL_MAX_WORDS
 *   • Every age-aware event/quest concept has all 3 band variants
 *   • No banned tier words in any user-facing string
 *   • No "Why This Matters in Real Life" pre-choice education in swipe events
 *     (the brief explicitly bans this phrase from new content)
 */
import {
  BANNED_TIER_WORDS,
  MAX_REVEAL_DURATION_MS,
  REQUIRED_AGE_BANDS,
  SWIPE_CHOICE_LABEL_MAX_WORDS,
  SWIPE_PROMPT_MAX_CHARS,
} from "../config/designRules";
import {
  CANONICAL_TERMS,
  ACRONYMS_REQUIRING_EXPANSION,
  buildProperNounExemptions,
} from "../config/financialLexicon";
import type { AgeBand } from "../data/avatars";
import { AVATARS } from "../data/avatars";
import type { SwipeEvent } from "../types/interactions";
import { SWIPE_EVENTS } from "../data/swipeEvents";
import { TUTORIAL_CARDS } from "../data/tutorialCards";
import { ALLOCATION_CHALLENGES } from "../data/allocationChallenges";
import { IMPULSE_MONSTER_ROUNDS } from "../data/bossBattles/impulseMonsterBattle";
import { QUEST_CONCEPTS, EVENT_CONCEPTS } from "../data/ageContent";
import { LEGACY_QUEST_CONCEPTS } from "../data/ageAwareConceptsLegacy";
// Phase 4 — lint coverage extends to advisor / cosmetic / news content so
// every authored string in the reward systems also obeys the no-tier-words
// rule (and surfaces the same authoring placeholder hits in coverage).
import { ADVISOR_CARDS } from "../data/advisors";
import { COSMETIC_ITEMS } from "../data/cosmetics";
import { ECONOMIC_CONDITIONS, HEADLINES } from "../data/economicConditions";
import { WEEKLY_THEMES } from "../data/weeklyThemes";
import { TAUNTS, SULKS, ADVISOR_TIPS, scoreToMoodBand } from "../data/impulseMonster";
import type { ImpulseMoodBand } from "../data/impulseMonster";
import { ROYAL_ADVISORS, ROYAL_ADVISOR_IDS } from "../data/royalAdvisor";
// Phase 6 — extend lint coverage to all Phase 5 boss content so tone rules
// (no tier words, no banned phrases) apply uniformly across the boss roster.
import { BOSSES } from "../data/bosses";
import { DEBT_ITEMS } from "../data/debtDragonData";
import { FOMO_PITCHES } from "../data/fomoPhantomData";
import { SCAM_ROUNDS } from "../data/scamShadowData";
import { INFLATION_ROUNDS } from "../data/inflationHydraData";
import { CHARACTERS } from "../data/characters";
// v3 — extend lint coverage to the Kingdom Upgrade Layer roster. Every
// building name/description/preview gets the same tier-word ban + age-band
// completeness checks as the rest of the content. Tier monotonicity is also
// enforced here (cost strictly increasing per building, unlockLevel non-
// decreasing per building) — see runContentLint().
import { KINGDOM_BUILDINGS } from "../data/kingdomBuildings";
// Task #21 / #26 — Royal Advisor verdict chip copy must obey the same
// banned-word / vocab / age-band-coverage rules as other authored lines.
import { ROYAL_ADVISOR_VERDICTS } from "../data/royalAdvisorVerdicts";

export type LintSeverity = "error" | "warning";

export interface LintFinding {
  severity: LintSeverity;
  source: string; // e.g. "swipeEvents.ts"
  id: string; // event/quest concept id
  rule: string;
  message: string;
}

const PHRASE_BAN = "why this matters in real life";

function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function findBannedTierWord(s: string): string | null {
  const lower = s.toLowerCase();
  for (const word of BANNED_TIER_WORDS) {
    // whole-word match using a simple regex
    const re = new RegExp(`(?:^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[^a-z0-9]|$)`, "i");
    if (re.test(lower)) return word;
  }
  return null;
}

function checkBannedWords(
  text: string,
  ctx: { source: string; id: string; field: string },
  out: LintFinding[],
): void {
  const hit = findBannedTierWord(text);
  if (hit) {
    out.push({
      severity: "error",
      source: ctx.source,
      id: ctx.id,
      rule: "no-tier-language",
      message: `${ctx.field} contains banned tier word "${hit}". Use neutral descriptors (Rule #3).`,
    });
  }
  if (text.toLowerCase().includes(PHRASE_BAN)) {
    out.push({
      severity: "error",
      source: ctx.source,
      id: ctx.id,
      rule: "no-pre-choice-education",
      message: `${ctx.field} contains the banned phrase "Why This Matters in Real Life". Move education into post-choice advisor reactions.`,
    });
  }
}

// ─── Vocabulary canonicalization ───────────────────────────────────────────

/**
 * Check a single string for banned synonym phrases (CANONICAL_TERMS).
 * Case-insensitive whole-phrase matching.
 */
function checkVocab(
  text: string,
  ctx: { source: string; id: string; field: string },
  out: LintFinding[],
): void {
  const lower = text.toLowerCase();
  for (const [banned, canonical] of Object.entries(CANONICAL_TERMS)) {
    if (lower.includes(banned.toLowerCase())) {
      out.push({
        severity: "error",
        source: ctx.source,
        id: ctx.id,
        rule: "vocab-synonym",
        message: `[VOCAB] ${ctx.field}: "${banned}" found — use "${canonical}"`,
      });
    }
  }
}

/**
 * Check a combined block of text (all strings for one card/quest variant)
 * for acronyms that appear without their parenthetical expansion.
 *
 * @param block   All user-facing strings for the variant, joined with spaces.
 * @param ctx     Source context for error reporting.
 * @param band    Age band label for the error message (or "" for global).
 * @param out     Findings accumulator.
 * @param exempt  Proper-noun token set — acronyms matching a token are skipped.
 */
function checkAcronymInBlock(
  block: string,
  ctx: { source: string; id: string },
  band: string,
  out: LintFinding[],
  exempt: Set<string>,
): void {
  for (const [acronym, expansion] of ACRONYMS_REQUIRING_EXPANSION) {
    if (exempt.has(acronym)) continue;

    // Whole-word uppercase match (acronyms are ALL_CAPS in source text).
    const acroRe = new RegExp(`(?:^|[^A-Z0-9])${acronym}(?:[^A-Z0-9]|$)`);
    if (!acroRe.test(block)) continue;

    // Also skip when the acronym appears immediately adjacent to a proper-noun
    // token (e.g., "Roth IRA" — "Roth" is a proper-noun token adjacent to
    // "IRA"). This covers compound proper-noun financial terms automatically.
    if (exempt.size > 0) {
      const words = block.split(/\s+/);
      let adjacentToProperNoun = false;
      for (let i = 0; i < words.length; i++) {
        const clean = words[i].replace(/[^A-Z0-9]/g, "");
        if (clean === acronym) {
          // Normalize to uppercase so exempt set membership is case-insensitive.
          const prev = i > 0 ? words[i - 1].replace(/[^A-Za-z]/g, "").toUpperCase() : "";
          const next =
            i < words.length - 1
              ? words[i + 1].replace(/[^A-Za-z]/g, "").toUpperCase()
              : "";
          if ((prev && exempt.has(prev)) || (next && exempt.has(next))) {
            adjacentToProperNoun = true;
            break;
          }
        }
      }
      if (adjacentToProperNoun) continue;
    }

    // If the expansion (or a parenthetical containing it) appears anywhere
    // in the same block, the first-appearance rule is satisfied.
    const expLower = expansion.toLowerCase();
    const blockLower = block.toLowerCase();
    if (blockLower.includes(expLower) || blockLower.includes(`(${expLower})`)) continue;

    out.push({
      severity: "error",
      source: ctx.source,
      id: ctx.id,
      rule: "acronym-no-expansion",
      message: `[ACRONYM] ${band ? band + ": " : ""}"${acronym}" used without first-appearance expansion — write "${acronym} (${expansion})" on first use in this card/quest.`,
    });
  }
}

/**
 * Build the proper-noun exemption set from live game data.
 * Call once at the start of runContentLint(); pass the result to every
 * checkAcronymInBlock() invocation.
 */
function buildProperNounExemptionsFromGameData(): Set<string> {
  const names: string[] = [];
  // (a) speaker IDs and NPC names from the character registry
  for (const c of CHARACTERS) {
    names.push(c.name);
    names.push(c.id);
  }
  // (b) boss ids and display names
  for (const b of BOSSES) {
    names.push(b.id);
    names.push(b.name);
  }
  // (c) advisor names
  for (const a of ADVISOR_CARDS) {
    names.push(a.name);
  }
  // (d) speaker values from swipe events
  for (const e of SWIPE_EVENTS) {
    if (e.speaker) names.push(e.speaker);
  }
  return buildProperNounExemptions(names);
}

// ─── Swipe events ──────────────────────────────────────────────────────────

export function lintSwipeEvent(e: SwipeEvent, source = "swipeEvents.ts"): LintFinding[] {
  const out: LintFinding[] = [];
  const ctx = (field: string) => ({ source, id: e.id, field });

  if (e.cardText.length > SWIPE_PROMPT_MAX_CHARS) {
    out.push({
      severity: "error",
      source,
      id: e.id,
      rule: "prompt-too-long",
      message: `cardText is ${e.cardText.length} chars (max ${SWIPE_PROMPT_MAX_CHARS}).`,
    });
  }
  for (const [side, label] of [
    ["leftLabel", e.leftLabel],
    ["rightLabel", e.rightLabel],
  ] as const) {
    const wc = wordCount(label);
    if (wc > SWIPE_CHOICE_LABEL_MAX_WORDS) {
      out.push({
        severity: "error",
        source,
        id: e.id,
        rule: "choice-label-too-long",
        message: `${side} "${label}" is ${wc} words (max ${SWIPE_CHOICE_LABEL_MAX_WORDS}).`,
      });
    }
  }
  checkBannedWords(e.cardText, ctx("cardText"), out);
  checkBannedWords(e.shortLesson, ctx("shortLesson"), out);
  checkBannedWords(e.leftLabel, ctx("leftLabel"), out);
  checkBannedWords(e.rightLabel, ctx("rightLabel"), out);

  // Phase 3 — every swipe card must declare a `speaker` so the SwipeDecisionCard
  // can render the speaker chip and so cameo-discovery (Advisors met X/5)
  // stays accurate. Catches regressions when new cards are added.
  if (!e.speaker || !e.speaker.trim()) {
    out.push({
      severity: "error",
      source,
      id: e.id,
      rule: "missing-speaker",
      message: `SwipeEvent "${e.id}" is missing a \`speaker\` (Phase 3 requirement).`,
    });
  }

  // Per-band coverage: hard error if any of the 3 required bands is missing.
  // Base copy counts as Builder (14-17); Explorer (10-13) and Analyst (18-20)
  // each require an explicit override with cardText.
  const presentBands = new Set<AgeBand>(["14-17"]);
  for (const band of REQUIRED_AGE_BANDS) {
    const ov = e.ageBandOverrides?.[band];
    if (ov?.cardText || band === "14-17") presentBands.add(band);
  }
  for (const band of REQUIRED_AGE_BANDS) {
    if (!presentBands.has(band)) {
      out.push({
        severity: "error",
        source,
        id: e.id,
        rule: "missing-band-variant",
        message: `Missing age-band override for "${band}". All 3 bands (10-13 / 14-17 / 18-20) must be covered.`,
      });
    }
  }
  // Lint override copy too.
  if (e.ageBandOverrides) {
    for (const band of REQUIRED_AGE_BANDS) {
      const ov = e.ageBandOverrides[band];
      if (!ov) continue;
      if (ov.cardText && ov.cardText.length > SWIPE_PROMPT_MAX_CHARS) {
        out.push({
          severity: "error",
          source,
          id: e.id,
          rule: "prompt-too-long",
          message: `ageBandOverrides[${band}].cardText is ${ov.cardText.length} chars (max ${SWIPE_PROMPT_MAX_CHARS}).`,
        });
      }
      if (ov.cardText) checkBannedWords(ov.cardText, ctx(`ageBandOverrides[${band}].cardText`), out);
      if (ov.shortLesson) checkBannedWords(ov.shortLesson, ctx(`ageBandOverrides[${band}].shortLesson`), out);
    }
  }
  return out;
}

// ─── Age-aware concepts ────────────────────────────────────────────────────

function lintConceptBands(
  id: string,
  variants: Partial<Record<AgeBand, unknown>>,
  source: string,
  rule: string,
): LintFinding[] {
  const out: LintFinding[] = [];
  for (const band of REQUIRED_AGE_BANDS) {
    if (!variants[band]) {
      out.push({
        severity: "error",
        source,
        id,
        rule,
        message: `Concept "${id}" missing required age-band variant "${band}".`,
      });
    }
  }
  return out;
}

// ─── Top-level runner ──────────────────────────────────────────────────────

export interface LintReport {
  findings: LintFinding[];
  errorCount: number;
  warningCount: number;
}

export async function runContentLint(): Promise<LintReport> {
  const findings: LintFinding[] = [];

  // Build proper-noun exemptions once — used by every checkAcronymInBlock call.
  const properNounExempt = buildProperNounExemptionsFromGameData();

  // v3 Task C — tutorial cards share the SwipeEvent shape and must obey
  // the same banned-word, age-band-coverage, and speaker rules. They are
  // intentionally not part of SWIPE_EVENTS (so they cannot leak into the
  // main pool), so we lint them in a parallel pass with a dedicated source.
  for (const e of TUTORIAL_CARDS) {
    findings.push(...lintSwipeEvent(e, "tutorialCards.ts"));
    const baseCtx = { source: "tutorialCards.ts", id: e.id };
    const baseBlock = [
      e.cardText, e.leftLabel, e.rightLabel, e.shortLesson,
      e.leftAdvisorReaction ?? "", e.rightAdvisorReaction ?? "",
      e.leftConsequencePreview ?? "", e.rightConsequencePreview ?? "",
    ].join(" ");
    for (const str of [e.cardText, e.leftLabel, e.rightLabel, e.shortLesson]) {
      checkVocab(str, { ...baseCtx, field: "base" }, findings);
    }
    checkAcronymInBlock(baseBlock, baseCtx, "14-17 (base)", findings, properNounExempt);
    if (e.ageBandOverrides) {
      for (const band of REQUIRED_AGE_BANDS) {
        const ov = e.ageBandOverrides[band];
        if (!ov) continue;
        const ovBlock = [ov.cardText ?? "", ov.shortLesson ?? ""].join(" ");
        if (ov.cardText) checkVocab(ov.cardText, { ...baseCtx, field: `${band}.cardText` }, findings);
        if (ov.shortLesson) checkVocab(ov.shortLesson, { ...baseCtx, field: `${band}.shortLesson` }, findings);
        checkAcronymInBlock(ovBlock, baseCtx, band, findings, properNounExempt);
      }
    }
  }

  for (const e of SWIPE_EVENTS) {
    findings.push(...lintSwipeEvent(e));
    // Vocab + acronym checks for swipe cards.
    // All user-facing strings for the base card + each band override are
    // checked as a single block (so an expansion in shortLesson covers the
    // acronym in cardText within the same variant).
    const baseCtx = { source: "swipeEvents.ts", id: e.id };
    const baseBlock = [
      e.cardText, e.leftLabel, e.rightLabel, e.shortLesson,
      e.leftAdvisorReaction ?? "", e.rightAdvisorReaction ?? "",
      e.leftConsequencePreview ?? "", e.rightConsequencePreview ?? "",
    ].join(" ");
    for (const str of [e.cardText, e.leftLabel, e.rightLabel, e.shortLesson]) {
      checkVocab(str, { ...baseCtx, field: "base" }, findings);
    }
    checkAcronymInBlock(baseBlock, baseCtx, "14-17 (base)", findings, properNounExempt);

    if (e.ageBandOverrides) {
      for (const band of REQUIRED_AGE_BANDS) {
        const ov = e.ageBandOverrides[band];
        if (!ov) continue;
        const ovBlock = [ov.cardText ?? "", ov.shortLesson ?? ""].join(" ");
        if (ov.cardText) checkVocab(ov.cardText, { ...baseCtx, field: `${band}.cardText` }, findings);
        if (ov.shortLesson) checkVocab(ov.shortLesson, { ...baseCtx, field: `${band}.shortLesson` }, findings);
        checkAcronymInBlock(ovBlock, baseCtx, band, findings, properNounExempt);
      }
    }
  }

  for (const c of ALLOCATION_CHALLENGES) {
    checkBannedWords(c.prompt, { source: "allocationChallenges.ts", id: c.id, field: "prompt" }, findings);
    checkBannedWords(c.shortLesson, { source: "allocationChallenges.ts", id: c.id, field: "shortLesson" }, findings);
    checkVocab(c.prompt, { source: "allocationChallenges.ts", id: c.id, field: "prompt" }, findings);
    checkVocab(c.shortLesson, { source: "allocationChallenges.ts", id: c.id, field: "shortLesson" }, findings);
  }

  for (const d of IMPULSE_MONSTER_ROUNDS) {
    for (const line of d.lines) {
      checkBannedWords(line.text, { source: "bossBattles/impulseMonsterBattle.ts", id: d.id, field: "line" }, findings);
    }
    for (const choice of d.choices) {
      checkBannedWords(choice.text, { source: "bossBattles/impulseMonsterBattle.ts", id: d.id, field: "choice.text" }, findings);
    }
  }

  for (const c of QUEST_CONCEPTS) {
    findings.push(...lintConceptBands(c.id, c.ageVariants, "ageAwareConcepts.ts (quests)", "missing-band-variant"));
    for (const band of REQUIRED_AGE_BANDS) {
      const v = c.ageVariants[band];
      if (!v) continue;
      const qCtx = { source: "ageAwareConcepts.ts", id: c.id };
      checkBannedWords(v.title, { ...qCtx, field: `${band}.title` }, findings);
      checkBannedWords(v.scenario, { ...qCtx, field: `${band}.scenario` }, findings);
      checkBannedWords(v.explanation, { ...qCtx, field: `${band}.explanation` }, findings);
      checkVocab(v.title, { ...qCtx, field: `${band}.title` }, findings);
      checkVocab(v.scenario, { ...qCtx, field: `${band}.scenario` }, findings);
      checkVocab(v.explanation, { ...qCtx, field: `${band}.explanation` }, findings);
      // Acronym block: combine scenario + all options + explanation
      const qBlock = [v.scenario, ...v.options.map((o) => o.text), v.explanation].join(" ");
      checkAcronymInBlock(qBlock, qCtx, band, findings, properNounExempt);
    }
  }

  for (const c of EVENT_CONCEPTS) {
    findings.push(...lintConceptBands(c.id, c.ageVariants, "ageAwareConcepts.ts (events)", "missing-band-variant"));
    for (const band of REQUIRED_AGE_BANDS) {
      const v = c.ageVariants[band];
      if (!v) continue;
      const eCtx = { source: "ageAwareConcepts.ts", id: c.id };
      checkBannedWords(v.title, { ...eCtx, field: `${band}.title` }, findings);
      checkBannedWords(v.story, { ...eCtx, field: `${band}.story` }, findings);
      checkBannedWords(v.educational, { ...eCtx, field: `${band}.educational` }, findings);
      checkBannedWords(v.realLife, { ...eCtx, field: `${band}.realLife` }, findings);
      checkVocab(v.title, { ...eCtx, field: `${band}.title` }, findings);
      checkVocab(v.story, { ...eCtx, field: `${band}.story` }, findings);
      checkVocab(v.educational, { ...eCtx, field: `${band}.educational` }, findings);
    }
  }

  // Phase 4 — advisor cards: ban tier words + vocab + acronym on name + flavor + per-band
  // principle lines. Catches "rare/epic/legendary" sneaking into authored
  // copy regardless of which band override an author edits.
  for (const a of ADVISOR_CARDS) {
    const aCtx = { source: "advisors.ts", id: a.id };
    checkBannedWords(a.name, { ...aCtx, field: "name" }, findings);
    checkBannedWords(a.buff.flavor, { ...aCtx, field: "buff.flavor" }, findings);
    checkVocab(a.name, { ...aCtx, field: "name" }, findings);
    checkVocab(a.buff.flavor, { ...aCtx, field: "buff.flavor" }, findings);
    for (const band of REQUIRED_AGE_BANDS) {
      const line = a.principle[band];
      if (!line) {
        findings.push({
          severity: "error",
          source: "advisors.ts",
          id: a.id,
          rule: "missing-band-variant",
          message: `Advisor "${a.id}" is missing principle line for band "${band}".`,
        });
        continue;
      }
      checkBannedWords(line, { ...aCtx, field: `principle.${band}` }, findings);
      checkVocab(line, { ...aCtx, field: `principle.${band}` }, findings);
      // Acronym block: name + flavor + this band's principle line
      const aBlock = [a.name, a.buff.flavor, line].join(" ");
      checkAcronymInBlock(aBlock, aCtx, band, findings, properNounExempt);
    }
  }

  // Phase 4 — cosmetic items: ban tier words on name + description.
  for (const c of COSMETIC_ITEMS) {
    checkBannedWords(c.name, { source: "cosmetics.ts", id: c.id, field: "name" }, findings);
    checkBannedWords(c.description, { source: "cosmetics.ts", id: c.id, field: "description" }, findings);
  }

  // Phase 4 — economic conditions + headlines.
  for (const cond of ECONOMIC_CONDITIONS) {
    const econCtx = { source: "economicConditions.ts", id: cond.id };
    checkBannedWords(cond.name, { ...econCtx, field: "name" }, findings);
    checkBannedWords(cond.summary, { ...econCtx, field: "summary" }, findings);
    checkVocab(cond.name, { ...econCtx, field: "name" }, findings);
    checkVocab(cond.summary, { ...econCtx, field: "summary" }, findings);
    const bands = HEADLINES[cond.id] ?? {};
    for (const band of REQUIRED_AGE_BANDS) {
      const pool = bands[band];
      if (!pool || pool.length === 0) {
        findings.push({
          severity: "error",
          source: "economicConditions.ts",
          id: cond.id,
          rule: "missing-band-variant",
          message: `Condition "${cond.id}" has no headlines for band "${band}".`,
        });
        continue;
      }
      pool.forEach((h, idx) => {
        checkBannedWords(h, { ...econCtx, field: `headlines.${band}[${idx}]` }, findings);
        checkVocab(h, { ...econCtx, field: `headlines.${band}[${idx}]` }, findings);
      });
      // Acronym block: condition name + summary + all headlines for this band
      const econBlock = [cond.name, cond.summary, ...pool].join(" ");
      checkAcronymInBlock(econBlock, econCtx, band, findings, properNounExempt);
    }
  }

  // Task #42 — weekly briefing themes: ban tier words on name + amplifier
  // label + every per-band headline, and require all 3 age bands present.
  for (const theme of WEEKLY_THEMES) {
    const themeCtx = { source: "weeklyThemes.ts", id: theme.id };
    checkBannedWords(theme.name, { ...themeCtx, field: "name" }, findings);
    checkBannedWords(
      theme.amplifierLabel,
      { ...themeCtx, field: "amplifierLabel" },
      findings,
    );
    for (const band of REQUIRED_AGE_BANDS) {
      const headline = theme.headlinePerBand[band];
      if (!headline || !headline.trim()) {
        findings.push({
          severity: "error",
          source: "weeklyThemes.ts",
          id: theme.id,
          rule: "missing-band-variant",
          message: `Weekly theme "${theme.id}" has no headline for band "${band}".`,
        });
        continue;
      }
      checkBannedWords(
        headline,
        { ...themeCtx, field: `headlinePerBand.${band}` },
        findings,
      );
      checkVocab(
        headline,
        { ...themeCtx, field: `headlinePerBand.${band}` },
        findings,
      );
      // Acronym block: theme name + amplifier + this band's headline.
      const block = [theme.name, theme.amplifierLabel, headline].join(" ");
      checkAcronymInBlock(block, themeCtx, band, findings, properNounExempt);
    }
  }

  // Phase 6 — boss roster: ban tier words on name + all 3 intro variants,
  // and ensure all 3 intros are present (Explorer / Builder / Analyst).
  for (const b of BOSSES) {
    checkBannedWords(b.name, { source: "bosses.ts", id: b.id, field: "name" }, findings);
    const intros: Array<[string, string]> = [
      ["intro", b.intro],
      ["introExplorer", b.introExplorer],
      ["introAnalyst", b.introAnalyst],
    ];
    for (const [field, text] of intros) {
      if (!text || !text.trim()) {
        findings.push({
          severity: "error",
          source: "bosses.ts",
          id: b.id,
          rule: "missing-band-variant",
          message: `Boss "${b.id}" missing ${field} copy.`,
        });
        continue;
      }
      checkBannedWords(text, { source: "bosses.ts", id: b.id, field }, findings);
    }
  }

  // Phase 6 — Phase 5 boss data: scan every player-facing string in the
  // four mini-game datasets. Catches "rare" / "epic" sneaking into pitch
  // copy, scam offer flavor, or inflation headlines.
  for (const d of DEBT_ITEMS) {
    checkBannedWords(d.name, { source: "debtDragonData.ts", id: d.id, field: "name" }, findings);
    checkBannedWords(d.why,  { source: "debtDragonData.ts", id: d.id, field: "why"  }, findings);
  }
  for (const p of FOMO_PITCHES) {
    checkBannedWords(p.hook, { source: "fomoPhantomData.ts", id: p.id, field: "hook" }, findings);
    checkBannedWords(p.body, { source: "fomoPhantomData.ts", id: p.id, field: "body" }, findings);
  }
  for (const r of SCAM_ROUNDS) {
    checkBannedWords(r.prompt, { source: "scamShadowData.ts", id: r.id, field: "prompt" }, findings);
    for (const o of r.offers) {
      checkBannedWords(o.text, { source: "scamShadowData.ts", id: `${r.id}/${o.id}`, field: "offer.text" }, findings);
      if (o.tell) {
        checkBannedWords(o.tell, { source: "scamShadowData.ts", id: `${r.id}/${o.id}`, field: "offer.tell" }, findings);
      }
    }
  }
  for (const r of INFLATION_ROUNDS) {
    checkBannedWords(r.headline, { source: "inflationHydraData.ts", id: r.id, field: "headline" }, findings);
  }

  // Task 2 / #26 — narrator content: ban tier words + vocab check on every
  // Royal Advisor's name, intro, and sample line. Both Magnus and Maeve are
  // covered so renaming either or rewriting their intro is automatically
  // re-linted.
  for (const id of ROYAL_ADVISOR_IDS) {
    const a = ROYAL_ADVISORS[id];
    const aCtx = { source: "royalAdvisor.ts", id: a.name };
    for (const [field, text] of [
      ["name", a.name],
      ["intro", a.intro],
      ["sample", a.sample],
    ] as const) {
      checkBannedWords(text, { ...aCtx, field }, findings);
      checkVocab(text, { ...aCtx, field }, findings);
    }
    // Task #27 — every age band must ship ≥1 preview line so the picker
    // never falls back across bands; each line is scanned for tier words
    // and banned vocab synonyms.
    for (const band of REQUIRED_AGE_BANDS) {
      const pool = a.samplesByBand[band as AgeBand];
      if (!pool || pool.length === 0) {
        findings.push({
          severity: "error",
          source: "royalAdvisor.ts",
          id: a.name,
          rule: "advisor-samples-missing-band",
          message: `samplesByBand.${band} is empty — every advisor needs at least one preview line per age band.`,
        });
        continue;
      }
      pool.forEach((line, i) => {
        const field = `samplesByBand.${band}[${i}]`;
        checkBannedWords(line, { ...aCtx, field }, findings);
        checkVocab(line, { ...aCtx, field }, findings);
      });
    }
  }

  // Task 2 — Phase 3 impulse monster: vocab check on taunts + sulks.
  for (const band of REQUIRED_AGE_BANDS) {
    const taunts = TAUNTS[band as AgeBand];
    const sulks = SULKS[band as AgeBand];
    taunts.forEach((line, i) =>
      checkVocab(line, { source: "impulseMonster.ts", id: `taunt-${band}-${i}`, field: `taunt.${band}[${i}]` }, findings),
    );
    sulks.forEach((line, i) =>
      checkVocab(line, { source: "impulseMonster.ts", id: `sulk-${band}-${i}`, field: `sulk.${band}[${i}]` }, findings),
    );
  }

  // Task #21 / #26 / #28 — Royal Advisor verdict chip lines: per-advisor
  // pools. Every advisor × verdict × age band must have ≥1 line; each line
  // is scanned for banned tier words + vocab. Ensures Maeve and Magnus both
  // ship full coverage rather than silently sharing Magnus's pool.
  for (const advisorId of ROYAL_ADVISOR_IDS) {
    const pool = ROYAL_ADVISOR_VERDICTS[advisorId];
    if (!pool) {
      findings.push({
        severity: "error",
        source: "royalAdvisorVerdicts.ts",
        id: `${advisorId}`,
        rule: "missing-advisor-pool",
        message: `ROYAL_ADVISOR_VERDICTS["${advisorId}"] is missing — every Royal Advisor needs a full verdict pool.`,
      });
      continue;
    }
    for (const verdict of ["nod", "eyebrow", "shake"] as const) {
      const byBand = pool[verdict];
      for (const band of REQUIRED_AGE_BANDS) {
        const lines = byBand?.[band];
        if (!lines || lines.length === 0) {
          findings.push({
            severity: "error",
            source: "royalAdvisorVerdicts.ts",
            id: `${advisorId}-${verdict}-${band}`,
            rule: "missing-band-variant",
            message: `ROYAL_ADVISOR_VERDICTS["${advisorId}"]["${verdict}"]["${band}"] has no lines.`,
          });
          continue;
        }
        lines.forEach((line, idx) => {
          const ctx = {
            source: "royalAdvisorVerdicts.ts",
            id: `${advisorId}-${verdict}-${band}-${idx}`,
            field: `${advisorId}.${verdict}.${band}[${idx}]`,
          };
          checkBannedWords(line, ctx, findings);
          checkVocab(line, ctx, findings);
        });
      }
    }
  }

  // Task #28 — impulse panel tips: every advisor × age band × mood band
  // must have a non-empty tip line. Catches a missing Maeve voice variant
  // before it ships as a silent fallback to Magnus.
  const MOOD_BANDS: readonly ImpulseMoodBand[] = ["sleepy", "stirring", "hungry", "engorged"];
  void scoreToMoodBand; // imported for type-flow / runtime parity
  for (const advisorId of ROYAL_ADVISOR_IDS) {
    const tipsForAdvisor = ADVISOR_TIPS[advisorId];
    if (!tipsForAdvisor) {
      findings.push({
        severity: "error",
        source: "impulseMonster.ts",
        id: `${advisorId}`,
        rule: "missing-advisor-pool",
        message: `ADVISOR_TIPS["${advisorId}"] is missing — every Royal Advisor needs impulse tip lines.`,
      });
      continue;
    }
    for (const band of REQUIRED_AGE_BANDS) {
      const byMood = tipsForAdvisor[band];
      for (const mood of MOOD_BANDS) {
        const line = byMood?.[mood];
        if (!line || !line.trim()) {
          findings.push({
            severity: "error",
            source: "impulseMonster.ts",
            id: `${advisorId}-${band}-${mood}`,
            rule: "missing-band-variant",
            message: `ADVISOR_TIPS["${advisorId}"]["${band}"]["${mood}"] is empty.`,
          });
          continue;
        }
        const ctx = {
          source: "impulseMonster.ts",
          id: `${advisorId}-${band}-${mood}`,
          field: `tip.${advisorId}.${band}.${mood}`,
        };
        checkBannedWords(line, ctx, findings);
        checkVocab(line, ctx, findings);
      }
    }
  }

  // Task #28 — every SwipeEvent must ship Maeve voice overrides for both
  // sides so her voice never silently falls back to Magnus's reaction.
  for (const e of SWIPE_EVENTS) {
    for (const [field, line] of [
      ["leftAdvisorReactionMaeve", e.leftAdvisorReactionMaeve],
      ["rightAdvisorReactionMaeve", e.rightAdvisorReactionMaeve],
    ] as const) {
      if (!line || !line.trim()) {
        findings.push({
          severity: "error",
          source: "swipeEvents.ts",
          id: e.id,
          rule: "missing-maeve-variant",
          message: `SwipeEvent "${e.id}" is missing ${field}. Both Royal Advisor voices must be authored.`,
        });
      }
    }
  }

  // Phase 4 — hard rule: every reward reveal animation MUST finish within
  // MAX_REVEAL_DURATION_MS (2.0s). We statically scan the three reveal
  // component sources for `duration:` and `delay:` numeric literals (in
  // seconds, framer-motion convention) and assert that the worst-case
  // (delay + duration) for any animated step does not exceed the cap.
  // Pure source-text scan so the lint stays node-only and zero-runtime.
  findings.push(...lintRevealDurations());

  // Quest option correctness invariant (error).
  // Every age-band variant must have EXACTLY ONE option with isCorrect: true.
  // Zero correct = ungraded; multiple correct = ambiguous grading.
  const allQuestConceptsForInvariant = [...QUEST_CONCEPTS, ...LEGACY_QUEST_CONCEPTS];
  for (const concept of allQuestConceptsForInvariant) {
    for (const band of REQUIRED_AGE_BANDS) {
      const v = concept.ageVariants[band];
      if (!v) continue;
      const correctCount = v.options.filter((o) => o.isCorrect).length;
      if (correctCount !== 1) {
        findings.push({
          severity: "error",
          source: "ageAwareConcepts (quests)",
          id: concept.id,
          rule: "quest-option-correctness-invariant",
          message: `[${band}] Expected exactly 1 correct option but found ${correctCount}. Each variant must have exactly one isCorrect: true option.`,
        });
      }
    }
  }

  // Quest answer anchor-bias check.
  // Warns when ALL provided band variants for a concept have the correct answer
  // at the same positional index (always-first, always-last, or always-same).
  // Client-side shuffle in QuestScreen already eliminates player-visible bias,
  // but flagging this helps authors write richer distractors and catches stale
  // data that predates the shuffle (a warning, not a build-stopper).
  const allQuestConcepts = [...QUEST_CONCEPTS, ...LEGACY_QUEST_CONCEPTS];
  const ALL_BANDS_FOR_BIAS = REQUIRED_AGE_BANDS;
  for (const concept of allQuestConcepts) {
    const positions: number[] = [];
    const totals: number[] = [];
    for (const band of ALL_BANDS_FOR_BIAS) {
      const v = concept.ageVariants[band];
      if (!v) continue;
      const idx = v.options.findIndex((o) => o.isCorrect);
      if (idx >= 0) {
        positions.push(idx);
        totals.push(v.options.length);
      }
    }
    if (positions.length < 2) continue;
    const allSame = positions.every((p) => p === positions[0]);
    if (!allSame) continue;
    const pos = positions[0];
    const isFirst = pos === 0;
    const isLast = totals.every((t) => pos === t - 1);
    const kind = isFirst ? "always-first" : isLast ? "always-last" : "always-same-position";
    findings.push({
      severity: "warning",
      source: "ageAwareConcepts (quests)",
      id: concept.id,
      rule: "quest-answer-anchor-bias",
      message: `All band variants have correct answer at index ${pos} (${kind}). Consider varying answer positions so options can't be guessed by position alone.`,
    });
  }

  // Quest answer length-bias check (error).
  // Flags any band variant where the correct answer is more than 1.3× the
  // mean length of the wrong answers — a reliable visual cue that reveals the
  // correct choice even before reading. All violations must be fixed in content.
  const LENGTH_BIAS_RATIO = 1.3;
  for (const concept of allQuestConcepts) {
    for (const band of REQUIRED_AGE_BANDS) {
      const v = concept.ageVariants[band];
      if (!v) continue;
      const correct = v.options.find((o) => o.isCorrect);
      const wrongs = v.options.filter((o) => !o.isCorrect);
      if (!correct || wrongs.length === 0) continue;
      const meanWrongLen = wrongs.reduce((sum, o) => sum + o.text.length, 0) / wrongs.length;
      if (correct.text.length > LENGTH_BIAS_RATIO * meanWrongLen) {
        findings.push({
          severity: "error",
          source: "ageAwareConcepts (quests)",
          id: concept.id,
          rule: "quest-answer-length-bias",
          message: `[${band}] Correct answer (${correct.text.length} chars) is >${LENGTH_BIAS_RATIO}× the mean wrong-answer length (${Math.round(meanWrongLen)} chars). Expand wrong answers to reduce visual bias.`,
        });
      }
    }
  }

  // Pool-level per-age-band correct-answer position distribution (error).
  // Across ALL quest concepts, no single answer position should account for
  // more than 35% of correct answers in any age band. Exceeding this threshold
  // makes it statistically possible to guess correctly by position alone.
  const POOL_BIAS_MAX_FRACTION = 0.35;
  const poolConcepts = [...QUEST_CONCEPTS, ...LEGACY_QUEST_CONCEPTS];
  for (const band of REQUIRED_AGE_BANDS) {
    const positionCounts: number[] = [];
    let total = 0;
    for (const concept of poolConcepts) {
      const v = concept.ageVariants[band];
      if (!v) continue;
      const idx = v.options.findIndex((o) => o.isCorrect);
      if (idx < 0) continue;
      positionCounts[idx] = (positionCounts[idx] ?? 0) + 1;
      total++;
    }
    for (let pos = 0; pos < positionCounts.length; pos++) {
      const count = positionCounts[pos] ?? 0;
      if (count === 0) continue;
      const fraction = count / total;
      if (fraction > POOL_BIAS_MAX_FRACTION) {
        const label = pos === 0 ? "first" : `position ${pos}`;
        findings.push({
          severity: "error",
          source: "ageAwareConcepts (quests)",
          id: `pool-distribution-${band}`,
          rule: "quest-pool-position-bias",
          message: `[${band}] Answer position ${label} holds ${count}/${total} (${(fraction * 100).toFixed(1)}%) of correct answers — exceeds ${(POOL_BIAS_MAX_FRACTION * 100).toFixed(0)}% cap. Redistribute correct answers across positions.`,
        });
      }
    }
  }

  // Note: LEGACY_QUEST_CONCEPTS are already included in QUEST_CONCEPTS (via ageContent.ts)
  // and are fully covered by the QUEST_CONCEPTS loop above. The separate LEGACY loop
  // was removed to prevent duplicate findings.

  // v3 — Kingdom Upgrade Layer roster.
  // Lints every building name + description + tier preview for banned tier
  // words and missing age-band variants, and verifies the per-building tier
  // monotonicity invariants enforced by the v3 design rules:
  //   • cost STRICTLY increasing across tiers 1 → 2 → 3
  //   • unlockLevel NON-DECREASING across tiers 1 → 2 → 3
  for (const b of KINGDOM_BUILDINGS) {
    const bCtx = { source: "kingdomBuildings.ts", id: b.id };
    checkBannedWords(b.name, { ...bCtx, field: "name" }, findings);
    checkVocab(b.name, { ...bCtx, field: "name" }, findings);

    // Description: ensure every band is present and lints cleanly.
    for (const band of REQUIRED_AGE_BANDS) {
      const desc = b.description[band];
      if (!desc || !desc.trim()) {
        findings.push({
          severity: "error",
          source: "kingdomBuildings.ts",
          id: b.id,
          rule: "missing-band-variant",
          message: `Building "${b.id}" is missing description for band "${band}".`,
        });
        continue;
      }
      checkBannedWords(desc, { ...bCtx, field: `description.${band}` }, findings);
      checkVocab(desc, { ...bCtx, field: `description.${band}` }, findings);
      // Acronym block: building name + this band's description.
      checkAcronymInBlock([b.name, desc].join(" "), bCtx, band, findings, properNounExempt);
    }

    // Strategy tip (v3 — "why this matters"): when present, every age band
    // must be filled in, banned tier words are forbidden, and any
    // "First Last"-shape capitalized phrase must be a *real* advisor /
    // character / boss / curated game term — never a hallucinated name
    // (the kind of regression that nearly shipped "Long-Game Lin" in
    // planning copy). The rule is general: we don't enumerate fake names;
    // we enumerate the legal set and flag everything else.
    if (b.strategyTip) {
      // Allowlist of capitalized multi-word phrases legal in tip copy.
      // Real game-data names come from live arrays so adding a new advisor
      // / character / boss automatically extends what tips can reference.
      const phraseAllowlist = new Set<string>([
        ...ADVISOR_CARDS.map((a) => a.name.toLowerCase()),
        ...CHARACTERS.map((c) => c.name.toLowerCase()),
        ...BOSSES.map((bo) => bo.name.toLowerCase()),
        // Curated game-domain proper nouns that aren't characters/advisors
        // but are legitimately referenced in strategy copy. Extend as
        // new game terms appear.
        "coin catcher",
        "kingdom sage",
        "trade winds",
        "study group",
        "royal advisor",
        "royal advisors",
        "build kingdom",
        "build tier",
        "money kingdom",
        // Revision 13: collectible advisor cards are now called Council Cards.
        "council card",
        "council cards",
        "card pack",
      ]);
      // Matches "First Last" or "First-Word Second" style capitalized
      // phrases of 2+ words. Single capitalized words (stat names like
      // "Investment" or "Mood") don't trigger this — they're checked by
      // the vocab pass.
      const phraseRegex = /\b[A-Z][a-z]+(?:[-\s][A-Z][a-z]+)+\b/g;
      for (const band of REQUIRED_AGE_BANDS) {
        const tip = b.strategyTip[band];
        if (!tip || !tip.trim()) {
          findings.push({
            severity: "error",
            source: "kingdomBuildings.ts",
            id: b.id,
            rule: "missing-band-variant",
            message: `Building "${b.id}" strategyTip missing for band "${band}".`,
          });
          continue;
        }
        checkBannedWords(tip, { ...bCtx, field: `strategyTip.${band}` }, findings);
        checkVocab(tip, { ...bCtx, field: `strategyTip.${band}` }, findings);
        // Lowercase sentence-initial letters so a sentence-start verb /
        // article ("Push Investment", "Keep Investment", "The Boss") never
        // combines with a following capitalized noun to look like a proper
        // name. Mid-sentence multi-cap phrases (the actual risk surface
        // for fake-advisor regressions) are unaffected.
        const normalized = tip.replace(
          /(^|[.!?]\s+)([A-Z])/g,
          (_m, prefix: string, ch: string) => prefix + ch.toLowerCase(),
        );
        const matches = normalized.match(phraseRegex) ?? [];
        for (const phrase of matches) {
          if (!phraseAllowlist.has(phrase.toLowerCase())) {
            findings.push({
              severity: "error",
              source: "kingdomBuildings.ts",
              id: b.id,
              rule: "unverified-proper-noun",
              message: `Building "${b.id}" strategyTip[${band}] references "${phrase}" — not in ADVISOR_CARDS / CHARACTERS / BOSSES or the curated game-term allowlist. If it's a real advisor, add it; otherwise rephrase or extend the allowlist.`,
            });
          }
        }
      }
    }

    // Per-tier preview lines: ban tier words + require all 3 bands.
    b.tiers.forEach((tier, idx) => {
      const tierNum = idx + 1;
      for (const band of REQUIRED_AGE_BANDS) {
        const preview = tier.preview[band];
        if (!preview || !preview.trim()) {
          findings.push({
            severity: "error",
            source: "kingdomBuildings.ts",
            id: b.id,
            rule: "missing-band-variant",
            message: `Building "${b.id}" tier ${tierNum} missing preview for band "${band}".`,
          });
          continue;
        }
        checkBannedWords(
          preview,
          { ...bCtx, field: `tiers[${tierNum}].preview.${band}` },
          findings,
        );
        checkVocab(
          preview,
          { ...bCtx, field: `tiers[${tierNum}].preview.${band}` },
          findings,
        );
      }
    });

    // Tier monotonicity — cost strictly increasing.
    for (let i = 1; i < b.tiers.length; i += 1) {
      const prev = b.tiers[i - 1];
      const curr = b.tiers[i];
      if (curr.cost <= prev.cost) {
        findings.push({
          severity: "error",
          source: "kingdomBuildings.ts",
          id: b.id,
          rule: "tier-cost-not-monotonic",
          message: `Building "${b.id}" tier ${i + 1} cost (${curr.cost}) must be strictly greater than tier ${i} cost (${prev.cost}).`,
        });
      }
      if (curr.unlockLevel < prev.unlockLevel) {
        findings.push({
          severity: "error",
          source: "kingdomBuildings.ts",
          id: b.id,
          rule: "tier-unlock-level-regression",
          message: `Building "${b.id}" tier ${i + 1} unlockLevel (${curr.unlockLevel}) must be ≥ tier ${i} unlockLevel (${prev.unlockLevel}).`,
        });
      }
    }
  }

  // Task 2 — Avatar XP-fairness invariant.
  // Per-avatar descriptions are now short one-liners; the XP-fairness
  // disclaimer is shown once above the avatar grid in OnboardingScreen.tsx.
  // Enforce that the screen still contains the "same XP" sentence so the
  // invariant can't silently regress when copy is reshuffled.
  // Only run in Node (CLI); skip silently in the browser bundle.
  if (typeof process !== "undefined" && process.versions?.node) {
    try {
      const fs = await import("node:fs");
      const url = await import("node:url");
      const path = await import("node:path");
      const here = path.dirname(url.fileURLToPath(import.meta.url));
      const onboardingPath = path.resolve(here, "../screens/OnboardingScreen.tsx");
      const src = fs.readFileSync(onboardingPath, "utf8").toLowerCase();
      if (!src.includes("same xp")) {
        findings.push({
          severity: "error",
          source: "OnboardingScreen.tsx",
          id: "avatar-grid",
          rule: "avatar-missing-xp-fairness",
          message:
            "[AVATAR] OnboardingScreen.tsx must show the XP-fairness disclaimer (must contain \"same XP\") above the avatar grid.",
        });
      }
    } catch (err) {
      // Surface as a finding rather than swallowing — a path/IO failure must
      // not silently bypass the invariant in CI.
      findings.push({
        severity: "error",
        source: "OnboardingScreen.tsx",
        id: "avatar-grid",
        rule: "avatar-missing-xp-fairness",
        message: `[AVATAR] Failed to verify OnboardingScreen.tsx disclaimer: ${(err as Error).message}`,
      });
    }
  }
  // Keep AVATARS imported so the relationship between this rule and the
  // avatar data is greppable.
  void AVATARS;

  const errorCount = findings.filter((f) => f.severity === "error").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;
  return { findings, errorCount, warningCount };
}

/**
 * Reveal-component animation duration enforcer.
 *
 * Scans the source text of each reveal component for framer-motion
 * `transition={{ duration: X, delay: Y }}` literals and flags any step
 * whose (delay + duration), in seconds, exceeds MAX_REVEAL_DURATION_MS.
 * Run only when invoked from Node (the linter CLI). In the browser the
 * filesystem reads no-op so app builds aren't affected.
 */
export function lintRevealDurations(): LintFinding[] {
  const out: LintFinding[] = [];

  // Skip entirely outside Node — this lint pass is build-time only.
  // (process is a Node global; check defensively.)
  type ProcessLike = { versions?: { node?: string } };
  const proc = (globalThis as { process?: ProcessLike }).process;
  if (!proc?.versions?.node) return out;

  // Lazy-require so the bundler never includes node:fs/node:path in the app.
  let fs: typeof import("node:fs");
  let path: typeof import("node:path");
  let url: typeof import("node:url");
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    fs = require("node:fs");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    path = require("node:path");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    url = require("node:url");
  } catch {
    return out;
  }

  // Resolve component dir relative to this source file. Works under both
  // tsx (ts source) and any future compiled invocation since we look up
  // the components folder, not a specific build artifact path.
  let here: string;
  try {
    // tsx provides import.meta.url at runtime.
    here = url.fileURLToPath(
      (import.meta as unknown as { url: string }).url ?? "",
    );
  } catch {
    return out;
  }
  if (!here) return out;
  const componentsDir = path.resolve(path.dirname(here), "..", "components");

  const REVEAL_FILES = [
    "AdvisorPackReveal.tsx",
    "NewsScrollReveal.tsx",
    "CosmeticChestReveal.tsx",
  ];
  const capSeconds = MAX_REVEAL_DURATION_MS / 1000;

  // Match `transition={{ ... duration: 0.45 ..., delay: 0.4 ... }}` blocks.
  // We scan the file line-by-line and, for each block we encounter, sum the
  // numeric `duration:` and `delay:` literals appearing in that block.
  // We also accept ternaries like `reduced ? 0.05 : 0.45` and conservatively
  // pick the LARGER value (so reduced-motion is never the basis of the cap).
  const numLit = "(?:\\d+(?:\\.\\d+)?)";
  // Captures the value(s). Either a bare literal or a `cond ? a : b` ternary.
  const valExpr = new RegExp(
    `(${numLit})|\\?\\s*${numLit}\\s*:\\s*(${numLit})`,
  );

  function pickMax(text: string): number {
    // Find every numeric literal in the snippet and take the max — this
    // tolerates ternaries (`reduced ? 0.05 : 0.45`) and constant-folds
    // multiple variants safely.
    const m = text.match(new RegExp(numLit, "g"));
    if (!m) return 0;
    return m.reduce((mx, s) => Math.max(mx, parseFloat(s) || 0), 0);
  }
  // Suppress an unused-var lint while keeping the intent comment near the
  // single-pick form above.
  void valExpr;

  for (const fname of REVEAL_FILES) {
    const full = path.join(componentsDir, fname);
    let src: string;
    try {
      src = fs.readFileSync(full, "utf8");
    } catch {
      out.push({
        severity: "warning",
        source: `components/${fname}`,
        id: fname,
        rule: "reveal-source-missing",
        message: `Reveal component not found at ${full}.`,
      });
      continue;
    }
    // Each `transition={{ ... }}` block (non-greedy, single-line is fine
    // for the current code style; framer-motion configs are written inline).
    const blockRe = /transition=\{\{([^}]*)\}\}/g;
    let blockMatch: RegExpExecArray | null;
    let blockIndex = 0;
    while ((blockMatch = blockRe.exec(src)) !== null) {
      blockIndex += 1;
      const inside = blockMatch[1] ?? "";
      // Pull out the duration and delay sub-expressions (everything until
      // the next comma at top level — good enough for inline literals).
      const durMatch = inside.match(/duration\s*:\s*([^,}]+)/);
      const delMatch = inside.match(/delay\s*:\s*([^,}]+)/);
      const dur = durMatch ? pickMax(durMatch[1] ?? "") : 0;
      const del = delMatch ? pickMax(delMatch[1] ?? "") : 0;
      const total = dur + del;
      if (total > capSeconds + 1e-9) {
        out.push({
          severity: "error",
          source: `components/${fname}`,
          id: `${fname}#block${blockIndex}`,
          rule: "reveal-duration-exceeded",
          message: `Animation step delay+duration = ${total.toFixed(2)}s exceeds MAX_REVEAL_DURATION_MS (${capSeconds.toFixed(2)}s). Tighten transition or split into staged reveal.`,
        });
      }
    }
  }
  return out;
}

export interface CoverageRow {
  source: string;
  id: string;
  bands: Record<AgeBand, boolean>;
  placeholders: PlaceholderHit[];
}

export interface PlaceholderHit {
  field: string;
  pattern: string;
  snippet: string;
}

export interface CoverageReport {
  rows: CoverageRow[];
  totals: { rows: number; complete: number; missing: number; placeholderRows: number };
}

/**
 * Patterns that flag a string as still being authoring placeholder content.
 * Anything matching these should NOT ship — coverage report surfaces them so
 * authors can find half-finished events at a glance.
 */
const PLACEHOLDER_PATTERNS: ReadonlyArray<{ name: string; re: RegExp }> = [
  { name: "TODO", re: /\bTODO\b/i },
  { name: "TBD", re: /\bTBD\b/i },
  { name: "FIXME", re: /\bFIXME\b/i },
  { name: "XXX", re: /\bXXX\b/ },
  { name: "lorem-ipsum", re: /\blorem ipsum\b/i },
  { name: "placeholder", re: /\bplaceholder\b/i },
  { name: "coming-soon", re: /\bcoming soon\b/i },
  { name: "template-id", re: /-template-id\b/i },
  { name: "ellipsis-only", re: /^[.…\s]+$/ },
];

function detectPlaceholders(field: string, text: string): PlaceholderHit[] {
  const out: PlaceholderHit[] = [];
  for (const p of PLACEHOLDER_PATTERNS) {
    if (p.re.test(text)) {
      out.push({
        field,
        pattern: p.name,
        snippet: text.length > 80 ? text.slice(0, 77) + "…" : text,
      });
    }
  }
  return out;
}

export function buildCoverageReport(): CoverageReport {
  const rows: CoverageRow[] = [];

  const allBandsTrue = (): Record<AgeBand, boolean> => ({
    "10-13": true,
    "14-17": true,
    "18-20": true,
  });

  for (const e of SWIPE_EVENTS) {
    const bands = allBandsTrue();
    for (const band of REQUIRED_AGE_BANDS) {
      if (band === "14-17") bands[band] = true;
      else bands[band] = Boolean(e.ageBandOverrides?.[band]?.cardText);
    }
    const placeholders: PlaceholderHit[] = [
      ...detectPlaceholders("id", e.id),
      ...detectPlaceholders("cardText", e.cardText),
      ...detectPlaceholders("shortLesson", e.shortLesson),
    ];
    rows.push({ source: "swipeEvents.ts", id: e.id, bands, placeholders });
  }
  for (const c of QUEST_CONCEPTS) {
    const bands = { "10-13": false, "14-17": false, "18-20": false } as Record<AgeBand, boolean>;
    const placeholders: PlaceholderHit[] = [];
    for (const band of REQUIRED_AGE_BANDS) {
      const v = c.ageVariants[band];
      bands[band] = Boolean(v);
      if (v) {
        placeholders.push(...detectPlaceholders(`${band}.title`, v.title));
        placeholders.push(...detectPlaceholders(`${band}.scenario`, v.scenario));
        placeholders.push(...detectPlaceholders(`${band}.explanation`, v.explanation));
      }
    }
    rows.push({ source: "quest concept", id: c.id, bands, placeholders });
  }
  for (const c of EVENT_CONCEPTS) {
    const bands = { "10-13": false, "14-17": false, "18-20": false } as Record<AgeBand, boolean>;
    const placeholders: PlaceholderHit[] = [];
    for (const band of REQUIRED_AGE_BANDS) {
      const v = c.ageVariants[band];
      bands[band] = Boolean(v);
      if (v) {
        placeholders.push(...detectPlaceholders(`${band}.title`, v.title));
        placeholders.push(...detectPlaceholders(`${band}.story`, v.story));
        placeholders.push(...detectPlaceholders(`${band}.educational`, v.educational));
        placeholders.push(...detectPlaceholders(`${band}.realLife`, v.realLife));
      }
    }
    rows.push({ source: "event concept", id: c.id, bands, placeholders });
  }

  const complete = rows.filter((r) => REQUIRED_AGE_BANDS.every((b) => r.bands[b])).length;
  const placeholderRows = rows.filter((r) => r.placeholders.length > 0).length;
  return {
    rows,
    totals: { rows: rows.length, complete, missing: rows.length - complete, placeholderRows },
  };
}
