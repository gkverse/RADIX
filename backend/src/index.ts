import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { db, sql } from "./db/index";

import { startCorrelationWorker } from "./workers/correlationWorker";
import { startLogRetention } from "./lib/logRetention";
import { testRedisConnection } from "./lib/redis";
import { initializeWorkers } from "./lib/queue";

import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";
import eventsRoutes from "./routes/events";
import webhookRoutes from "./routes/webhooks";
import incidentRoutes from "./routes/incidents";
import teamRoutes from "./routes/team";
import slackRoutes from "./routes/slack";
import statusRoutes from "./routes/status";
import {
  loginLimiter,
  registerLimiter,
  eventsLimiter,
} from "./middleware/rateLimits";
import { errorHandler } from "./middleware/errorHandler";
import { initSocketServer } from "./lib/socket";

const app = express();
const httpServer = createServer(app);

export { db };

// ── Socket.io ─────────────────────────────────────────────────────────────────
// Must be initialised before routes so emitToProject() works
initSocketServer(httpServer);

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.FRONTEND_URL
      ? process.env.FRONTEND_URL.split(",").map((s) => s.trim())
      : "http://localhost:5173",
    credentials: true,
  }),
);

// Preserve raw body buffer for HMAC signature checks (GitHub webhooks)
app.use(
  express.json({
    limit: "10mb",
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use("/api/auth/register", registerLimiter);
app.use("/api/auth/login", loginLimiter);
app.use("/api/events", eventsLimiter);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/slack", slackRoutes);
app.use("/api/status", statusRoutes);
app.use("/api", incidentRoutes);
app.use("/api", teamRoutes);

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", async (_req, res) => {
  try {
    await sql`SELECT 1`;
    res.json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(503).json({
      status: "error",
      database: "disconnected",
      error: err?.message,
    });
  }
});

// ── Error handler (must be last) ──────────────────────────────────────────────
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, async () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
  console.log(`📊 Health check: curl http://localhost:${PORT}/health`);

  const redisOk = await testRedisConnection();
  if (redisOk) {
    initializeWorkers();
  } else {
    startCorrelationWorker();
  }

  startLogRetention();
});

export default app;
