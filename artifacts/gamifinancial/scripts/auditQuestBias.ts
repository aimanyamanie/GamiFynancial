/**
 * Quest answer position bias audit.
 *
 * Reports correct-answer position distribution across all quest concept
 * variants (3 age bands × 63 concepts).  Run before and after adding
 * client-side shuffle to document the baseline vs. patched state.
 *
 * Usage:
 *   tsx scripts/auditQuestBias.ts
 */

import { QUEST_CONCEPTS } from "../src/data/ageAwareConcepts";
import { LEGACY_QUEST_CONCEPTS } from "../src/data/ageAwareConceptsLegacy";
import type { AgeBand } from "../src/data/avatars";

const ALL_BANDS: AgeBand[] = ["10-13", "14-17", "18-20"];
const allConcepts = [...QUEST_CONCEPTS, ...LEGACY_QUEST_CONCEPTS];

interface Row {
  conceptId: string;
  band: AgeBand;
  position: number;
  total: number;
  correctText: string;
}

const rows: Row[] = [];

for (const concept of allConcepts) {
  for (const band of ALL_BANDS) {
    const v = concept.ageVariants[band];
    if (!v) continue;
    const idx = v.options.findIndex((o) => o.isCorrect);
    if (idx < 0) continue;
    rows.push({
      conceptId: concept.id,
      band,
      position: idx,
      total: v.options.length,
      correctText: v.options[idx].text.slice(0, 60),
    });
  }
}

// ── Position distribution ────────────────────────────────────────────────────
const maxPos = rows.reduce((m, r) => Math.max(m, r.position), 0);
const distrib: number[] = Array.from({ length: maxPos + 1 }, () => 0);
for (const r of rows) distrib[r.position]++;

console.log("=== Quest Answer Position Bias Audit ===\n");
console.log(`Total variants analyzed: ${rows.length}`);
console.log("Correct-answer position distribution:\n");
const labels = ["A (first)", "B       ", "C       ", "D (last)"];
for (let i = 0; i <= maxPos; i++) {
  const count = distrib[i] ?? 0;
  const pct = ((count / rows.length) * 100).toFixed(1);
  const bar = "█".repeat(Math.round(count / 2));
  console.log(`  Pos ${labels[i] ?? String(i)}: ${String(count).padStart(3)}  (${pct.padStart(4)}%)  ${bar}`);
}

// ── Anchor-biased concepts ───────────────────────────────────────────────────
console.log("\n--- Concepts where correct answer is always at the same position ---");

const byConceptId = new Map<string, Row[]>();
for (const r of rows) {
  const arr = byConceptId.get(r.conceptId) ?? [];
  arr.push(r);
  byConceptId.set(r.conceptId, arr);
}

type AnchorKind = "always-first" | "always-last" | "always-mid";
interface AnchorHit {
  conceptId: string;
  kind: AnchorKind;
  positions: string;
}
const anchored: AnchorHit[] = [];

for (const [conceptId, conceptRows] of byConceptId) {
  if (conceptRows.length < 2) continue;
  const allFirst = conceptRows.every((r) => r.position === 0);
  const allLast = conceptRows.every((r) => r.position === r.total - 1);
  const allMid = !allFirst && !allLast && conceptRows.every((r) => r.position === conceptRows[0].position);
  const positions = conceptRows.map((r) => `${r.band}:${r.position}`).join(" ");
  if (allFirst) anchored.push({ conceptId, kind: "always-first", positions });
  else if (allLast) anchored.push({ conceptId, kind: "always-last", positions });
  else if (allMid) anchored.push({ conceptId, kind: "always-mid", positions });
}

if (anchored.length === 0) {
  console.log("  ✅  None detected — positions vary across bands.");
} else {
  for (const a of anchored) {
    const icon = a.kind === "always-first" ? "⚠️ " : a.kind === "always-last" ? "⚠️ " : "ℹ️ ";
    console.log(`  ${icon} ${a.conceptId}  [${a.kind}]  ${a.positions}`);
  }
}

// ── Per-age-band position distribution ──────────────────────────────────────
console.log("\n--- Per-age-band correct-answer position distribution ---");
const LENGTH_BIAS_RATIO = 1.3;
for (const band of ALL_BANDS) {
  const bandRows = rows.filter((r) => r.band === band);
  const total = bandRows.length;
  const dist: number[] = Array.from({ length: 4 }, () => 0);
  for (const r of bandRows) dist[r.position] = (dist[r.position] ?? 0) + 1;
  const parts = dist.map((n, i) => {
    const pct = total > 0 ? ((n / total) * 100).toFixed(1) : "0.0";
    const flag = total > 0 && n / total > LENGTH_BIAS_RATIO / (LENGTH_BIAS_RATIO + 1) ? " ⚠️ >35%" : "";
    return `${labels[i] ?? String(i)}=${n}(${pct}%)${flag}`;
  });
  console.log(`  ${band}: ${parts.join("  ")}`);
}

// ── Correct-answer length outliers (1.3× mean wrong) ────────────────────────
console.log("\n--- Length-bias check (correct > 1.3× mean wrong-answer length) ---");

interface LengthHit { conceptId: string; band: AgeBand; correctLen: number; meanWrongLen: number }
const lengthHits: LengthHit[] = [];

for (const concept of allConcepts) {
  for (const band of ALL_BANDS) {
    const v = concept.ageVariants[band];
    if (!v) continue;
    const correct = v.options.find((o) => o.isCorrect);
    const wrongs = v.options.filter((o) => !o.isCorrect);
    if (!correct || wrongs.length === 0) continue;
    const meanWrongLen = wrongs.reduce((s, o) => s + o.text.length, 0) / wrongs.length;
    if (correct.text.length > meanWrongLen * LENGTH_BIAS_RATIO) {
      lengthHits.push({ conceptId: concept.id, band, correctLen: correct.text.length, meanWrongLen: Math.round(meanWrongLen) });
    }
  }
}

if (lengthHits.length === 0) {
  console.log("  ✅  No significant length outliers detected.");
} else {
  for (const h of lengthHits) {
    console.log(`  ⚠️  ${h.conceptId} [${h.band}]  correct=${h.correctLen}ch  meanWrong=${h.meanWrongLen}ch  ratio=${(h.correctLen/h.meanWrongLen).toFixed(2)}×`);
  }
}

console.log("\n=== Done ===");
