import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { serveProduction } from './production';
import { pool } from '@workspace/db';

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);
app.get('/api/readyz', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    await pool.query('SELECT 1 FROM trial_tracking.management_audit LIMIT 0');
    res.json({ status: 'ready' });
  } catch { res.status(503).json({ status: 'not_ready' }); }
});
if (process.env.NODE_ENV === 'production') {
  if (!process.env.TRIAL_PUBLIC_DIR) throw Error('TRIAL_PUBLIC_DIR required in production');
  serveProduction(app, process.env.TRIAL_PUBLIC_DIR);
}

export default app;
