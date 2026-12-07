import { Router, type IRouter } from "express";
import healthRouter from "./health";
import weeklyBriefingRouter from "./weeklyBriefing";
import trialRouter from "./trial";

const router: IRouter = Router();

router.use(healthRouter);
router.use(weeklyBriefingRouter);
router.use(trialRouter);

export default router;
