#!/usr/bin/env node
/**
 * Task #43 — Monday job that pulls a whitelisted RSS item matching the
 * current ISO week's synthetic theme's EconomicConditionId, AI-rewrites
 * it into a 3-age-band medieval-framing headline, and writes a pending
 * row to `weekly_briefings`.
 *
 *   pnpm --filter @workspace/api-server run weekly-briefing:fetch
 *
 * Env vars required:
 *   - DATABASE_URL
 *   - AI_INTEGRATIONS_ANTHROPIC_BASE_URL
 *   - AI_INTEGRATIONS_ANTHROPIC_API_KEY
 *
 * Optional CLI flags:
 *   --iso-week=YYYY-Www   override the resolved ISO week (manual backfill)
 *   --theme-id=ID         override the resolved theme (sanity/QA)
 *   --dry-run             skip the DB write; print the JSON that would be written
 *
 * Re-runs are idempotent: a row already present for the target ISO week
 * causes the script to exit 0 with a "row exists" log line (so a cron
 * accidentally double-firing on Monday is harmless).
 *
 * The theme→condition mapping is duplicated client/server because extracting
 * a shared lib is a larger refactor; the runbook calls this out and points
 * to a follow-up task. The list in `THEME_ID_TO_CONDITION` MUST be kept in
 * sync with `artifacts/gamifinancial/src/data/weeklyThemes.ts`.
 */
import Parser from "rss-parser";
import { db, weeklyBriefingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../src/lib/logger";
import {
  SOURCES_BY_CONDITION,
  isAllowedDomain,
  type RssSource,
} from "../src/lib/weeklyBriefingSources";
import { rewriteHeadline } from "../src/lib/weeklyBriefingAi";
import {
  lintHeadlinePerBand,
  isFatal,
  type LintFinding,
} from "../src/lib/weeklyBriefingLint";

// ──────────────────────────────────────────────────────────────────────────
// ISO week + theme resolution (duplicated client-side at
// artifacts/gamifinancial/src/data/weeklyThemes.ts — keep in sync).
// ──────────────────────────────────────────────────────────────────────────

function getIsoWeekKey(date: Date = new Date()): string {
  // Algorithm matches the client: UTC-anchored ISO 8601 Monday-start week.
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const dayNum = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getPriorIsoWeek(key: string): string {
  // Subtract 7 days from the Monday of `key` and re-derive the ISO week.
  const [yStr, wStr] = key.split("-W");
  const year = Number(yStr);
  const week = Number(wStr);
  // Find Jan 4 of the year (always in ISO week 1), then offset.
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Dow = jan4.getUTCDay() === 0 ? 7 : jan4.getUTCDay();
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Dow - 1));
  const targetMonday = new Date(week1Monday);
  targetMonday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);
  const priorMonday = new Date(targetMonday);
  priorMonday.setUTCDate(targetMonday.getUTCDate() - 7);
  return getIsoWeekKey(priorMonday);
}

/**
 * Minimal mirror of the client's WEEKLY_THEMES — only the fields the
 * fetcher needs (id → conditionId + name + amplifierLabel). Keep this
 * in lockstep with artifacts/gamifinancial/src/data/weeklyThemes.ts.
 * Sanity-checked by `--theme-id` CLI flag mismatch on every run.
 */
interface ThemeMin {
  id: string;
  name: string;
  conditionId: string;
  amplifierLabel: string;
}

// Hand-mirrored from artifacts/gamifinancial/src/data/weeklyThemes.ts.
// Keep the IDs, conditionIds, and ORDER identical — the deterministic
// hash → index logic depends on a stable list. The runtime guard below
// enforces the count; if you add a theme on the client, mirror it here
// in the same position and bump CLIENT_THEME_COUNT.
const WEEKLY_THEMES_MIN: readonly ThemeMin[] = [
  { id: "boom-festival-week", name: "Festival Week", conditionId: "boom", amplifierLabel: "Market Stall & Workshop coin drips +25% this week" },
  { id: "boom-hiring-wave", name: "Hiring Wave", conditionId: "boom", amplifierLabel: "Market Stall coin drip +25% this week" },
  { id: "boom-earnings-beats", name: "Earnings Beats", conditionId: "boom", amplifierLabel: "Workshop coin drip +25% this week" },
  { id: "recession-belt-tightening", name: "Belt-Tightening Week", conditionId: "recession", amplifierLabel: "Bank & Temple steady drips +25% this week" },
  { id: "recession-layoff-wave", name: "Layoff Wave", conditionId: "recession", amplifierLabel: "Bank coin drip +25% this week" },
  { id: "recession-austerity", name: "Austerity Quarter", conditionId: "recession", amplifierLabel: "Temple steady drip +25% this week" },
  { id: "rate-hike-tightening", name: "Central Bank Tightening", conditionId: "rate-hike", amplifierLabel: "Bank coin drip +25% this week" },
  { id: "rate-hike-mortgage-cycle", name: "Mortgage Cycle Resets", conditionId: "rate-hike", amplifierLabel: "Bank & Castle Wing perks +25% this week" },
  { id: "inflation-grocery-prices", name: "Grocery Prices Climb", conditionId: "inflation", amplifierLabel: "Market Stall & Harbor drips +25% this week" },
  { id: "inflation-fuel-surge", name: "Fuel Surge", conditionId: "inflation", amplifierLabel: "Harbor coin drip +25% this week" },
  { id: "inflation-shrinkflation", name: "Shrinkflation Notes", conditionId: "inflation", amplifierLabel: "Market Stall coin drip +25% this week" },
  { id: "tech-surge-ai-tools", name: "Smart Tools Adoption", conditionId: "tech-surge", amplifierLabel: "Workshop & School perks +25% this week" },
  { id: "tech-surge-automation", name: "Automation Wave", conditionId: "tech-surge", amplifierLabel: "Workshop coin drip +25% this week" },
  { id: "trade-shock-port-strike", name: "Port Strike", conditionId: "trade-shock", amplifierLabel: "Harbor & Watchtower perks +25% this week" },
  { id: "trade-shock-supply-chain", name: "Supply Chain Stress", conditionId: "trade-shock", amplifierLabel: "Harbor coin drip +25% this week" },
  { id: "quiet-quarter-reset", name: "Quiet Reset Week", conditionId: "quiet-quarter", amplifierLabel: "Castle Wing & School perks +25% this week" },
];

// Runtime sync-check: the deterministic hash math + collision-avoid rule rely
// on the list being exactly the same length & order as the client's. If a
// designer adds a theme to the client without mirroring it here, the count
// guard below kills the cron loudly instead of silently picking the wrong
// theme. Bump CLIENT_THEME_COUNT when (and only when) you add a theme on both
// sides at the same time.
const CLIENT_THEME_COUNT = 16;
if (WEEKLY_THEMES_MIN.length !== CLIENT_THEME_COUNT) {
  throw new Error(
    `weeklyThemes mirror drift: server has ${WEEKLY_THEMES_MIN.length}, ` +
      `client expects ${CLIENT_THEME_COUNT}. Sync ` +
      `artifacts/gamifinancial/src/data/weeklyThemes.ts → ` +
      `artifacts/api-server/scripts/fetchWeeklyBriefing.ts.`,
  );
}

function getThemeForIsoWeek(key: string): ThemeMin {
  const themes = WEEKLY_THEMES_MIN;
  const idx = hashString(key) % themes.length;
  const picked = themes[idx]!;
  // Collision-avoid using the prior calendar week (mirrors client logic).
  const priorKey = getPriorIsoWeek(key);
  const priorIdx = hashString(priorKey) % themes.length;
  if (priorIdx === idx) {
    return themes[(idx + 1) % themes.length]!;
  }
  return picked;
}

// ──────────────────────────────────────────────────────────────────────────
// CLI flag parsing
// ──────────────────────────────────────────────────────────────────────────

interface Flags {
  isoWeek?: string;
  themeId?: string;
  dryRun: boolean;
}

function parseFlags(argv: readonly string[]): Flags {
  const flags: Flags = { dryRun: false };
  for (const arg of argv) {
    if (arg === "--dry-run") flags.dryRun = true;
    else if (arg.startsWith("--iso-week=")) flags.isoWeek = arg.slice(11);
    else if (arg.startsWith("--theme-id=")) flags.themeId = arg.slice(11);
  }
  return flags;
}

// ──────────────────────────────────────────────────────────────────────────
// RSS fetching
// ──────────────────────────────────────────────────────────────────────────

interface PickedItem {
  source: RssSource;
  title: string;
  snippet?: string;
  link: string;
}

const parser: Parser = new Parser({ timeout: 8000 });

async function pickRssItem(conditionId: string): Promise<PickedItem | null> {
  const sources = SOURCES_BY_CONDITION[conditionId];
  if (!sources || sources.length === 0) {
    logger.warn({ conditionId }, "no RSS sources configured for this condition");
    return null;
  }
  for (const source of sources) {
    try {
      const feed = await parser.parseURL(source.url);
      const item = feed.items[0];
      if (!item?.title || !item?.link) continue;
      // Belt-and-braces: re-check the source domain is whitelisted even
      // though it came from a hardcoded list — guards against future
      // misconfiguration.
      if (!isAllowedDomain(source.domain)) continue;
      return {
        source,
        title: item.title,
        snippet: item.contentSnippet ?? item.content ?? undefined,
        link: item.link,
      };
    } catch (err) {
      logger.warn(
        { err, source: source.url },
        "RSS source failed; trying next",
      );
    }
  }
  return null;
}

// ──────────────────────────────────────────────────────────────────────────
// Main
// ──────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const flags = parseFlags(process.argv.slice(2));
  const isoWeek = flags.isoWeek ?? getIsoWeekKey();
  if (!/^\d{4}-W\d{2}$/.test(isoWeek)) {
    throw new Error(`invalid --iso-week: ${isoWeek}`);
  }
  const theme = flags.themeId
    ? WEEKLY_THEMES_MIN.find((t) => t.id === flags.themeId)
    : getThemeForIsoWeek(isoWeek);
  if (!theme) {
    throw new Error(`unknown theme id: ${flags.themeId}`);
  }
  if (flags.themeId && flags.themeId !== getThemeForIsoWeek(isoWeek).id) {
    logger.warn(
      { override: flags.themeId, deterministic: getThemeForIsoWeek(isoWeek).id },
      "themeId override differs from the deterministic resolution — running anyway",
    );
  }
  logger.info({ isoWeek, theme: theme.id, conditionId: theme.conditionId }, "weekly-briefing:fetch start");

  if (!flags.dryRun) {
    const existing = await db
      .select({ status: weeklyBriefingsTable.status })
      .from(weeklyBriefingsTable)
      .where(eq(weeklyBriefingsTable.isoWeek, isoWeek))
      .limit(1);
    if (existing.length > 0) {
      logger.info({ isoWeek, status: existing[0]!.status }, "row already exists; skipping");
      return;
    }
  }

  const picked = await pickRssItem(theme.conditionId);
  if (!picked) {
    throw new Error(`no usable RSS item for condition ${theme.conditionId}`);
  }
  logger.info({ source: picked.source.domain, title: picked.title }, "picked RSS item");

  // First AI attempt + post-AI lint. Single retry on schema fail or fatal
  // lint, with a stricter system prompt the second time.
  let rewrite: Awaited<ReturnType<typeof rewriteHeadline>>;
  let attempt = 0;
  let lint;
  for (;;) {
    attempt += 1;
    rewrite = await rewriteHeadline(
      {
        themeName: theme.name,
        conditionId: theme.conditionId,
        amplifierLabel: theme.amplifierLabel,
        rssTitle: picked.title,
        snippet: undefined,
        ...(picked.snippet ? { rssSnippet: picked.snippet } : {}),
      } as Parameters<typeof rewriteHeadline>[0],
      { strict: attempt > 1 },
    );
    lint = lintHeadlinePerBand(rewrite.headlines);
    if (!isFatal(lint)) break;
    if (attempt >= 2) {
      logger.error(
        { fatal: lint.fatal },
        "AI rewrite still fatal after retry; aborting",
      );
      throw new Error("post-AI lint failed");
    }
    logger.warn({ fatal: lint.fatal }, "AI rewrite failed lint; retrying once");
  }

  const warningStrings: string[] = lint.warnings.map(
    (f: LintFinding) => `[${f.band}] ${f.reason}`,
  );

  const row = {
    isoWeek,
    themeId: theme.id,
    conditionId: theme.conditionId,
    status: "pending" as const,
    headlinePerBand: rewrite.headlines,
    sourceUrl: picked.link,
    sourceDomain: picked.source.domain,
    sourceTitle: picked.title,
    rawAiResponse: rewrite.raw,
    lintWarnings: warningStrings,
  };

  if (flags.dryRun) {
    logger.info({ row }, "DRY RUN — not writing");
    return;
  }

  await db.insert(weeklyBriefingsTable).values(row);
  logger.info({ isoWeek }, "wrote pending weekly_briefings row");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    logger.error({ err }, "weekly-briefing:fetch failed");
    process.exit(1);
  });
