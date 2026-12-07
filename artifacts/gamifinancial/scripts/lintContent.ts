/**
 * CLI runner for the content linter. Run via `pnpm --filter @workspace/gamifinancial run lint:content`.
 * Exits non-zero on any error-severity finding so it can gate CI / typecheck.
 */
import { runContentLint } from "../src/services/contentLinter";

const report = await runContentLint();

const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const GREEN = "\x1b[32m";
const DIM = "\x1b[2m";
const RESET = "\x1b[0m";

if (report.findings.length === 0) {
  console.log(`${GREEN}✓${RESET} Content lint passed — no findings.`);
  process.exit(0);
}

const byFile = new Map<string, typeof report.findings>();
for (const f of report.findings) {
  const list = byFile.get(f.source) ?? [];
  list.push(f);
  byFile.set(f.source, list);
}

for (const [source, list] of byFile) {
  console.log(`\n${DIM}${source}${RESET}`);
  for (const f of list) {
    const color = f.severity === "error" ? RED : YELLOW;
    const tag = f.severity === "error" ? "ERROR" : "WARN ";
    console.log(`  ${color}${tag}${RESET} [${f.id}] (${f.rule}) ${f.message}`);
  }
}

console.log(
  `\n${report.errorCount > 0 ? RED : GREEN}${report.errorCount} error(s)${RESET}, ` +
    `${report.warningCount > 0 ? YELLOW : DIM}${report.warningCount} warning(s)${RESET}`,
);

process.exit(report.errorCount > 0 ? 1 : 0);
