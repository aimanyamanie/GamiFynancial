/**
 * One-time codemod: inserts stable `id` fields into QuestOption objects in
 * ageAwareConcepts.ts and ageAwareConceptsLegacy.ts.
 *
 * ID format: `<conceptId>-<band>-opt-<a|b|c|d>`
 *   e.g. "qc-windfall-10-13-opt-a"
 *
 * The script is idempotent: options that already have an `id:` field are
 * counted as "skipped" and left untouched.
 *
 * Usage:
 *   tsx scripts/addOptionIds.ts            # writes in-place
 *   tsx scripts/addOptionIds.ts --dry-run  # prints stats only
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dataDir = resolve(__dirname, "../src/data");

const DRY_RUN = process.argv.includes("--dry-run");
const OPTION_LETTERS = ["a", "b", "c", "d", "e"];

function processFile(filePath: string): { changed: number; skipped: number } {
  const src = readFileSync(filePath, "utf8");
  const lines = src.split("\n");
  const result: string[] = [];
  let changed = 0;
  let skipped = 0;

  let currentConceptId: string | null = null;
  let currentBand: string | null = null;
  let inOptions = false;
  let optionIndex = 0;
  let bracketDepth = 0;

  for (const line of lines) {
    // Detect qc- concept id — resets all tracking
    const qcIdMatch = line.match(/^\s+id:\s+["'`](qc-[^"'`]+)["'`]/);
    if (qcIdMatch) {
      currentConceptId = qcIdMatch[1];
      currentBand = null;
      inOptions = false;
      optionIndex = 0;
      bracketDepth = 0;
      result.push(line);
      continue;
    }

    // Non-qc id (ec- event concepts, etc.) — clear quest context
    const anyIdMatch = line.match(/^\s+id:\s+["'`]([^"'`]+)["'`]/);
    if (anyIdMatch && !anyIdMatch[1].startsWith("qc-")) {
      currentConceptId = null;
      currentBand = null;
      inOptions = false;
      result.push(line);
      continue;
    }

    // Detect age band change within a quest concept
    const bandMatch = line.match(/"(10-13|14-17|18-20)":\s*\{/);
    if (bandMatch && currentConceptId) {
      currentBand = bandMatch[1];
      inOptions = false;
      optionIndex = 0;
      bracketDepth = 0;
      result.push(line);
      continue;
    }

    // Detect options: [ array opening
    if (/^\s+options:\s*\[$/.test(line) && currentConceptId && currentBand) {
      inOptions = true;
      optionIndex = 0;
      bracketDepth = 1;
      result.push(line);
      continue;
    }

    if (inOptions) {
      // Track bracket depth to know when we leave the options array
      for (const ch of line) {
        if (ch === "[") bracketDepth++;
        if (ch === "]") bracketDepth--;
      }
      if (bracketDepth <= 0) {
        inOptions = false;
        result.push(line);
        continue;
      }

      // Match an option object opening: (whitespace){ text:
      const optMatch = line.match(/^\s*\{\s*text:/);
      if (optMatch && currentConceptId && currentBand) {
        // Idempotent: skip if id field already present
        if (/\bid\s*:/.test(line)) {
          skipped++;
          result.push(line);
          continue;
        }
        const letter = OPTION_LETTERS[optionIndex] ?? "x";
        const id = `${currentConceptId}-${currentBand}-opt-${letter}`;
        // Insert `id: "...", ` immediately after the opening brace
        const newLine = line.replace(/^(\s*\{)\s*text:/, `$1 id: "${id}", text:`);
        changed++;
        optionIndex++;
        result.push(newLine);
        continue;
      }
    }

    result.push(line);
  }

  const output = result.join("\n");
  if (!DRY_RUN) {
    writeFileSync(filePath, output, "utf8");
  }
  return { changed, skipped };
}

const files = [
  resolve(dataDir, "ageAwareConcepts.ts"),
  resolve(dataDir, "ageAwareConceptsLegacy.ts"),
];

for (const f of files) {
  const { changed, skipped } = processFile(f);
  const label = f.split("/").pop()!;
  console.log(`${label}: ${changed} ids added${skipped > 0 ? `, ${skipped} already had ids` : ""}`);
}
if (DRY_RUN) console.log("(dry run — no files written)");
