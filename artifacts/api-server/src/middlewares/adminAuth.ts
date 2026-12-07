/**
 * Task #43 — admin bearer-token guard for the weekly briefing review endpoints.
 *
 * Compares against `process.env.WEEKLY_BRIEFING_ADMIN_TOKEN` using a constant-
 * time check. When the env var is unset the endpoints return 401 — the kill
 * switch for the admin surface is the absence of the secret, not a code path.
 */
import type { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "crypto";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      reviewerId?: string;
    }
  }
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function requireAdminToken(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const expected = process.env["WEEKLY_BRIEFING_ADMIN_TOKEN"];
  if (!expected) {
    res
      .status(401)
      .json({ error: "admin token not configured on server" });
    return;
  }
  const header = req.header("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  const provided = match?.[1]?.trim() ?? "";
  if (!provided || !safeEqual(provided, expected)) {
    res.status(401).json({ error: "invalid admin token" });
    return;
  }
  // Optional reviewer identity for audit trail. Trimmed + length-capped so a
  // malformed header can't bloat the DB row.
  const rawId = req.header("x-reviewer-id");
  if (typeof rawId === "string") {
    const trimmed = rawId.trim().slice(0, 80);
    if (trimmed.length > 0) req.reviewerId = trimmed;
  }
  next();
}
