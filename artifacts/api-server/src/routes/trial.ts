import { Router, type IRouter } from "express";
import { z } from "zod/v4";
import {
  identify,
  startAttempt,
  readAttempt,
  appendEvents,
} from "../trial/store";
import { TrialError } from "../trial/validation";
const router: IRouter = Router();
router.use("/trial", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.set("Referrer-Policy", "no-referrer");
  next();
});
const token = (req: import("express").Request) =>
  /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.header("authorization") ?? "")?.[1] ??
  "";
router.get("/trial/invitation", async (req, res) => {
  res.json(await identify(token(req)));
});
router.post("/trial/start", async (req, res) => {
  res.json(await startAttempt(token(req), req.body));
});
router.get("/trial/sessions/:id", async (req, res) => {
  res.json(
    await readAttempt(token(req), z.string().uuid().parse(req.params.id)),
  );
});
router.post("/trial/events", async (req, res) => {
  res.json(await appendEvents(token(req), req.body));
});
router.use(
  "/trial",
  (
    error: unknown,
    _req: import("express").Request,
    res: import("express").Response,
    _next: import("express").NextFunction,
  ) => {
    if (error instanceof TrialError) {
      res.status(error.status).json({ error: error.code });
      return;
    }
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "invalid_trial_request" });
      return;
    }
    if ((error as { code?: string })?.code === "23505") {
      res.status(409).json({ error: "duplicate_choice_or_sequence" });
      return;
    }
    // Do not expose SQL, request bodies, tokens or personal text in diagnostics.
    res.status(503).json({ error: "tracking_unavailable" });
  },
);
export default router;
