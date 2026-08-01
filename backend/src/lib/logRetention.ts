import cron from "node-cron";
import { db } from "../db/index";
import { metrics, logs } from "../db/schema";
import { lt } from "drizzle-orm";

// =============================================================================
// LOG RETENTION
//
// WHAT IT DOES IN PLAIN TERMS:
//   Automatically deletes metric readings and log entries older than 30 days.
//   Runs at 2 AM every night. Incidents are NEVER deleted — only raw events.
//
// WHY THIS IS NECESSARY:
//   The demo app sends a metric row every 5 seconds.
//   That is 17,280 rows per day per project.
//   Without cleanup: Supabase free tier (500MB) fills up in weeks.
//   With cleanup: only the last 30 days are kept — plenty for the baseline
//   engine (which only needs the last 30 readings) and for trend analysis.
//
// WHAT GETS DELETED:  metrics older than 30 days
//                     logs older than 30 days
// WHAT STAYS FOREVER: incidents, incident_comments, deployments, users, projects
//
// HOW TO START IT (Person 1 adds this to src/index.ts):
//   import { startLogRetention } from './lib/logRetention'
//   startLogRetention()   // call after server.listen()
// =============================================================================

const RETENTION_DAYS = 30;
const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

// Runs at 2:00 AM every day
// Cron format: second minute hour day month weekday
const RETENTION_CRON = "0 0 2 * * *";

// ─────────────────────────────────────────────────────────────────────────────
// Deletion job
// ─────────────────────────────────────────────────────────────────────────────

async function runRetention(): Promise<void> {
  const cutoff = new Date(Date.now() - RETENTION_MS);

  console.log(
    `[retention] Running cleanup — deleting events older than ${cutoff.toISOString().split("T")[0]}`,
  );

  try {
    // Delete old metrics
    // Drizzle's delete().where() returns the deleted rows on Postgres
    const deletedMetrics = await db
      .delete(metrics)
      .where(lt(metrics.recordedAt, cutoff))
      .returning({ id: metrics.id });

    // Delete old logs
    const deletedLogs = await db
      .delete(logs)
      .where(lt(logs.createdAt, cutoff))
      .returning({ id: logs.id });

    console.log(
      `[retention] ✅ Cleanup complete —`,
      `deleted ${deletedMetrics.length} metric rows,`,
      `${deletedLogs.length} log rows`,
    );
  } catch (err: any) {
    // Non-fatal — old rows stay until tomorrow's run
    // Server keeps running normally
    console.error("[retention] Cleanup failed:", err.message);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Start export
// ─────────────────────────────────────────────────────────────────────────────

let retentionTask: ReturnType<typeof cron.schedule> | null = null;

/**
 * Starts the log retention cron job.
 *
 * Call once from backend/src/index.ts after the server starts:
 *
 *   import { startLogRetention } from './lib/logRetention'
 *   server.listen(PORT, () => {
 *     startCorrelationWorker()
 *     startLogRetention()        // ← add this line
 *   })
 *
 * The job runs automatically at 2 AM every night.
 */
export function startLogRetention(): void {
  if (retentionTask) {
    console.warn("[retention] Already running");
    return;
  }

  retentionTask = cron.schedule(RETENTION_CRON, runRetention);

  console.log(
    `[retention] ✅ Started — will delete events older than ${RETENTION_DAYS} days at 2 AM daily`,
  );
}

/**
 * Runs the cleanup job immediately without waiting for the 2 AM schedule.
 * Useful for testing and for an initial cleanup after deployment.
 *
 * Usage:
 *   import { runRetentionNow } from './lib/logRetention'
 *   await runRetentionNow()
 */
export async function runRetentionNow(): Promise<void> {
  console.log("[retention] Running manual cleanup...");
  await runRetention();
}
