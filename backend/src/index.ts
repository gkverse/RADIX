import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./db/schema";

import { startCorrelationWorker } from "./workers/correlationWorker";
import { startLogRetention } from "./lib/logRetention";

import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";
import eventsRoutes from "./routes/events";
import webhookRoutes from "./routes/webhooks";
import incidentRoutes from "./routes/incidents";
import teamRoutes from "./routes/team";
import slackRoutes from "./routes/slack";

import {
  loginLimiter,
  registerLimiter,
  eventsLimiter,
} from "./middleware/rateLimits";
import { errorHandler } from "./middleware/errorHandler";
import { initSocketServer } from "./lib/socket";

const app = express();
const httpServer = createServer(app);

// ── Database ─────────────────────────────────────────────────────────────────
const sql = postgres(process.env.DATABASE_URL!);
export const db = drizzle(sql, { schema });

// ── Socket.io ─────────────────────────────────────────────────────────────────
// Must be initialised before routes so emitToProject() works
initSocketServer(httpServer);

// ── NOTE: initializeWorkers() removed ────────────────────────────────────────
// Person 1's initializeWorkers() was creating stub BullMQ workers on the
// 'correlation' queue. Those stub workers were picking up jobs and doing
// nothing — preventing Person 2's correlation worker from processing them.
// Person 2's correlationWorker.ts handles ALL incident creation via polling.

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "10mb" }));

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

// Person 2's routes — mounted at /api so paths resolve correctly:
//   /api/projects/:projectId/incidents  (incident list)
//   /api/incidents/:id                  (incident detail)
//   /api/incidents/:id/comments         (comments)
//   /api/projects/:projectId/members    (team list)
//   /api/projects/:projectId/invite     (invite)
app.use("/api", incidentRoutes);
app.use("/api", teamRoutes);

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", async (req, res) => {
  try {
    await sql`SELECT 1`;
    res.json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});

// ── Error handler (must be last) ──────────────────────────────────────────────
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
  console.log(`📊 Health check: curl http://localhost:${PORT}/health`);

  // Start Person 2's correlation worker
  // Polls every 10 seconds — handles ALL incident creation with root-cause analysis
  startCorrelationWorker();

  // Start log retention — deletes metric + log rows older than 30 days at 2 AM daily
  startLogRetention();
});

export default app;
