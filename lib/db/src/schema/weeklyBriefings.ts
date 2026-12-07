import {
  pgTable,
  text,
  jsonb,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";

/**
 * Task #43 — real-world flavor overlay for the Weekly Royal Briefing.
 *
 * The Monday backend job (`pnpm --filter @workspace/api-server run weekly-briefing:fetch`)
 * resolves the current ISO week's synthetic theme (deterministic, owned by
 * the game client's `weeklyThemes.ts`), pulls a whitelisted RSS item that
 * matches the theme's EconomicConditionId, AI-rewrites it into a medieval-
 * framing 3-age-band headline, and writes a row here with `status = pending`.
 *
 * A human reviewer flips it to `approved` (token-gated admin endpoints).
 * Only `approved` rows are exposed to the game client — anything else falls
 * back silently to the deterministic synthetic headline.
 */
export const weeklyBriefingsTable = pgTable("weekly_briefings", {
  /** ISO-8601 week key, e.g. `2026-W22`. Primary key — one row per week. */
  isoWeek: varchar("iso_week", { length: 10 }).primaryKey(),
  /** The synthetic theme id chosen for this week (must match the client's deterministic pick). */
  themeId: text("theme_id").notNull(),
  /** EconomicConditionId the theme maps to (drives RSS source selection). */
  conditionId: text("condition_id").notNull(),
  /** Lifecycle: pending → approved | rejected. Only approved is served to the game. */
  status: varchar("status", { length: 16 })
    .$type<"pending" | "approved" | "rejected">()
    .notNull()
    .default("pending"),
  /** AI-rewritten medieval-framing headline per age band. */
  headlinePerBand: jsonb("headline_per_band")
    .$type<{ "10-13": string; "14-17": string; "18-20": string }>()
    .notNull(),
  /** Original RSS item URL (audit). */
  sourceUrl: text("source_url").notNull(),
  /** Hostname of the source feed — surfaced to the game client + telemetry. */
  sourceDomain: text("source_domain").notNull(),
  /** Original RSS item title (audit). */
  sourceTitle: text("source_title").notNull(),
  /** Full raw model response — kept for the admin review screen + audit. */
  rawAiResponse: text("raw_ai_response"),
  /** Post-AI lint warnings (not fatal). Fatal lint = row not written. */
  lintWarnings: jsonb("lint_warnings").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewerNote: text("reviewer_note"),
  /** Reviewer identity for audit trail (from `X-Reviewer-Id` header). Null if unset. */
  approvedBy: text("approved_by"),
});

export type WeeklyBriefingRow = typeof weeklyBriefingsTable.$inferSelect;
export type InsertWeeklyBriefingRow = typeof weeklyBriefingsTable.$inferInsert;

export const AGE_BAND_HEADLINES = z.object({
  "10-13": z.string().min(1).max(160),
  "14-17": z.string().min(1).max(160),
  "18-20": z.string().min(1).max(160),
});
