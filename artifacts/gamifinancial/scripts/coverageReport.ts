/**
 * CLI coverage report: prints, per event/quest concept, which age bands are
 * authored. Run via `pnpm --filter @workspace/gamifinancial run coverage:content`.
 * Always exits 0 — this is informational only, not a gate.
 */
import { buildCoverageReport } from "../src/services/contentLinter";
import { REQUIRED_AGE_BANDS } from "../src/config/designRules";

const report = buildCoverageReport();

const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const DIM = "\x1b[2m";
const RESET = "\x1b[0m";

const cell = (ok: boolean) => (ok ? `${GREEN}✓${RESET}` : `${RED}✗${RESET}`);

const groups = new Map<string, typeof report.rows>();
for (const r of report.rows) {
  const list = groups.get(r.source) ?? [];
  list.push(r);
  groups.set(r.source, list);
}

console.log(`\nGamifinancial — content coverage by age band\n`);
console.log(`${DIM}id`.padEnd(40) + REQUIRED_AGE_BANDS.map((b) => b).join("  ") + RESET);

for (const [source, rows] of groups) {
  console.log(`\n${DIM}-- ${source} --${RESET}`);
  for (const r of rows) {
    const label = r.id.padEnd(40);
    const cells = REQUIRED_AGE_BANDS.map((b) => `   ${cell(r.bands[b])}  `).join("");
    console.log(label + cells);
  }
}

console.log(
  `\n${report.totals.complete}/${report.totals.rows} entries fully covered ` +
    `${DIM}(${report.totals.missing} missing at least one band)${RESET}`,
);

const placeholderRows = report.rows.filter((r) => r.placeholders.length > 0);
if (placeholderRows.length === 0) {
  console.log(`${GREEN}✓${RESET} no placeholder strings detected.\n`);
} else {
  console.log(
    `\n${RED}${placeholderRows.length}${RESET} entries contain placeholder strings:\n`,
  );
  for (const row of placeholderRows) {
    console.log(`  ${row.id} ${DIM}(${row.source})${RESET}`);
    for (const ph of row.placeholders) {
      console.log(`    ${RED}${ph.pattern}${RESET} in ${ph.field}: "${ph.snippet}"`);
    }
  }
  console.log("");
}
