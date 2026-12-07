/**
 * Task #43 — Weekly Royal Briefing endpoints.
 *
 *   GET  /weekly-briefing/current?isoWeek=YYYY-Www      — public
 *   GET  /weekly-briefing/admin/pending                 — token-gated
 *   POST /weekly-briefing/admin/:isoWeek/approve        — token-gated
 *   POST /weekly-briefing/admin/:isoWeek/reject         — token-gated
 *
 * The public endpoint only ever returns rows in `status = 'approved'`.
 * Anything else (including 'pending' and 'rejected') returns 404 so the
 * game client falls back to the synthetic headline silently.
 */
import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { weeklyBriefingsTable } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod/v4";
import { requireAdminToken } from "../middlewares/adminAuth";

const ISO_WEEK_RE = /^\d{4}-W\d{2}$/;
const isoWeekSchema = z.string().regex(ISO_WEEK_RE);
const noteSchema = z
  .object({ note: z.string().max(500).optional() })
  .optional();

const router: IRouter = Router();

router.get("/weekly-briefing/current", async (req, res) => {
  const parse = isoWeekSchema.safeParse(req.query["isoWeek"]);
  if (!parse.success) {
    res.status(400).json({ error: "isoWeek must match YYYY-Www" });
    return;
  }
  const isoWeek = parse.data;
  const rows = await db
    .select({
      isoWeek: weeklyBriefingsTable.isoWeek,
      themeId: weeklyBriefingsTable.themeId,
      headlinePerBand: weeklyBriefingsTable.headlinePerBand,
      sourceDomain: weeklyBriefingsTable.sourceDomain,
    })
    .from(weeklyBriefingsTable)
    .where(
      and(
        eq(weeklyBriefingsTable.isoWeek, isoWeek),
        eq(weeklyBriefingsTable.status, "approved"),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row) {
    res.status(404).json({ error: "no approved row for this week" });
    return;
  }
  res.json(row);
});

router.get(
  "/weekly-briefing/admin/pending",
  requireAdminToken,
  async (_req, res) => {
    const rows = await db
      .select()
      .from(weeklyBriefingsTable)
      .where(eq(weeklyBriefingsTable.status, "pending"))
      .orderBy(desc(weeklyBriefingsTable.createdAt))
      .limit(20);
    res.json({ rows });
  },
);

router.post(
  "/weekly-briefing/admin/:isoWeek/approve",
  requireAdminToken,
  async (req, res) => {
    const raw = req.params["isoWeek"];
    const isoWeek = typeof raw === "string" ? raw : "";
    if (!isoWeek || !ISO_WEEK_RE.test(isoWeek)) {
      res.status(400).json({ error: "isoWeek must match YYYY-Www" });
      return;
    }
    const bodyParse = noteSchema.safeParse(req.body);
    if (!bodyParse.success) {
      res.status(400).json({ error: "invalid body" });
      return;
    }
    const existing = await db
      .select()
      .from(weeklyBriefingsTable)
      .where(eq(weeklyBriefingsTable.isoWeek, isoWeek))
      .limit(1);
    const row = existing[0];
    if (!row) {
      res.status(404).json({ error: "no row for this week" });
      return;
    }
    if (row.status !== "pending") {
      res
        .status(409)
        .json({ error: `row is ${row.status}, not pending` });
      return;
    }
    const updated = await db
      .update(weeklyBriefingsTable)
      .set({
        status: "approved",
        reviewedAt: new Date(),
        reviewerNote: bodyParse.data?.note ?? null,
        approvedBy: req.reviewerId ?? null,
      })
      .where(eq(weeklyBriefingsTable.isoWeek, isoWeek))
      .returning();
    res.json(updated[0]);
  },
);

router.post(
  "/weekly-briefing/admin/:isoWeek/reject",
  requireAdminToken,
  async (req, res) => {
    const raw = req.params["isoWeek"];
    const isoWeek = typeof raw === "string" ? raw : "";
    if (!isoWeek || !ISO_WEEK_RE.test(isoWeek)) {
      res.status(400).json({ error: "isoWeek must match YYYY-Www" });
      return;
    }
    const bodyParse = noteSchema.safeParse(req.body);
    if (!bodyParse.success) {
      res.status(400).json({ error: "invalid body" });
      return;
    }
    const existing = await db
      .select()
      .from(weeklyBriefingsTable)
      .where(eq(weeklyBriefingsTable.isoWeek, isoWeek))
      .limit(1);
    const row = existing[0];
    if (!row) {
      res.status(404).json({ error: "no row for this week" });
      return;
    }
    if (row.status !== "pending") {
      res
        .status(409)
        .json({ error: `row is ${row.status}, not pending` });
      return;
    }
    const updated = await db
      .update(weeklyBriefingsTable)
      .set({
        status: "rejected",
        reviewedAt: new Date(),
        reviewerNote: bodyParse.data?.note ?? null,
        approvedBy: req.reviewerId ?? null,
      })
      .where(eq(weeklyBriefingsTable.isoWeek, isoWeek))
      .returning();
    res.json(updated[0]);
  },
);

export default router;
