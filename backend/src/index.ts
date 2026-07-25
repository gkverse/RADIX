import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./db/schema";
import cron from "node-cron";
//import { startCorrelationWorker } from "./workers/correlationWorker";
//import { startLogRetention } from './lib/logRetention'

import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";
import eventsRoutes from "./routes/events";
import webhookRoutes from "./routes/webhooks";
import incidentsRoutes from "./routes/incidents";
import slackRoutes from "./routes/slack";
import {
  loginLimiter,
  registerLimiter,
  eventsLimiter,
} from "./middleware/rateLimits";
import { errorHandler } from "./middleware/errorHandler";
import { detectIncidents } from "./services/correlationService";
import { initSocketServer } from "./lib/socket";
import { initializeWorkers } from "./lib/queue";
import { logs } from "./db/schema";
import { lt } from "drizzle-orm";

const app = express();
const httpServer = createServer(app);

// Database connection
const sql = postgres(process.env.DATABASE_URL!);
export const db = drizzle(sql, { schema });

// Socket.io initialization
initSocketServer(httpServer);

// Queue workers initialization
initializeWorkers();

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "10mb" }));

// Rate limiting
app.use("/api/auth/register", registerLimiter);
app.use("/api/auth/login", loginLimiter);
app.use("/api/events", eventsLimiter);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/incidents", incidentsRoutes);
app.use("/api/slack", slackRoutes);

// Health endpoint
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

// Error handling (MUST be last)
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
  console.log(`📊 Health check: curl http://localhost:${PORT}/health`);
  //startCorrelationWorker();
  //startLogRetention()

  // COMMENTED OUT: Person 2's correlation worker handles ALL incident creation
  // Person 1's cron job was creating incidents with hardcoded thresholds
  // Person 2's worker has superior root-cause analysis, deployment correlation, and confidence levels
  // cron.schedule('*/5 * * * * *', () => {
  //   detectIncidents()
  // })
  console.log(
    "🔍 Correlation engine delegated to Person 2 worker (handles ALL incident creation)",
  );

  // Start log retention cron job (every day at 2 AM)
  cron.schedule("0 2 * * *", async () => {
    try {
      console.log("[cron] Running log retention sweep...");
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      await db.delete(logs).where(lt(logs.createdAt, thirtyDaysAgo));
      console.log(`[cron] Deleted old logs`);
    } catch (err: any) {
      console.error("[cron] Log retention failed:", err.message);
    }
  });
  console.log("📋 Log retention started (runs daily at 2 AM)");
});

export default app;
