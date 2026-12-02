import { db } from "../db/index.js";
import { metrics } from "../db/schema.js";
import { eq, desc, and } from "drizzle-orm";
import type { Baseline, MetricEvent } from "../types/index.js";

// =============================================================================
// BASELINE ENGINE
//
// WHAT IT DOES IN PLAIN TERMS:
//   Figures out what "normal" looks like for a given service, then tells
//   the correlation worker whether the current metric reading is unusual.
//
// ROLE IN THE SYSTEM:
//   Called first by correlationWorker.ts on every metric event.
//   Acts as a gatekeeper — if the reading is normal, nothing else runs.
//   If anomalous, passes control (and the computed baselines) to ruleEngine.ts
//
// WHY ROLLING STATISTICS INSTEAD OF FIXED THRESHOLDS:
//   A fixed threshold like "alert if errorRate > 20%" breaks for services
//   that naturally run at 15% error rate (e.g. a retry-heavy payment service).
//   Rolling mean + stddev means each service's alert threshold adapts to
//   ITS OWN normal behaviour, not a global arbitrary number.
// =============================================================================

// ─────────────────────────────────────────────────────────────────────────────
// Pure math functions — no database, fully testable
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Computes the average of an array of numbers.
 */
export function calculateMean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * Computes population standard deviation.
 *
 * In plain terms: "how much do these numbers normally vary from their average?"
 * A small stddev means the numbers are usually close to the average.
 * A large stddev means the numbers jump around a lot.
 *
 * We use population stddev (not sample stddev) because we want to describe
 * THIS dataset, not estimate a larger population.
 *
 * Returns 0 if fewer than 2 values (can't compute variance from one point).
 */
export function calculateStddev(values: number[], mean: number): number {
  if (values.length < 2) return 0;
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Determines if a value is anomalous compared to its baseline.
 *
 * Standard statistical rule: a value is "unusual" if it's more than
 * 2 standard deviations above the mean. This catches roughly 97.5%
 * of genuine anomalies while generating very few false alarms.
 *
 * Falls back to an absolute threshold when there isn't enough history
 * yet (fewer than 5 readings — can't compute meaningful stats from 2-3 points).
 */
export function isMetricAnomalous(
  current: number,
  baseline: Baseline,
  absoluteFallback: number,
): boolean {
  if (baseline.sampleSize < 5) {
    // Not enough history — use the hardcoded absolute threshold
    return current > absoluteFallback;
  }
  // Normal statistical detection: anomalous if current > mean + (2 × stddev)
  return current > baseline.mean + 2 * baseline.stddev;
}

// ─────────────────────────────────────────────────────────────────────────────
// Database query
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fetches the last 30 metric readings for a given project + service.
 * Returns all four numeric columns in one query (avoids 4 separate DB calls).
 *
 * Ordered newest-first so we always look at the most recent window.
 */
async function fetchRecentReadings(
  projectId: string,
  serviceName: string,
): Promise<
  { cpu: number; errorRate: number; responseTime: number; dbLatency: number }[]
> {
  return db
    .select({
      cpu: metrics.cpu,
      errorRate: metrics.errorRate,
      responseTime: metrics.responseTime,
      dbLatency: metrics.dbLatency,
    })
    .from(metrics)
    .where(
      and(
        eq(metrics.projectId, projectId),
        eq(metrics.serviceName, serviceName),
      ),
    )
    .orderBy(desc(metrics.recordedAt))
    .limit(31);
}

// ─────────────────────────────────────────────────────────────────────────────
// Baseline computation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Computes mean + stddev from an array of raw values.
 * Returns the Baseline object the rule engine expects.
 */
function toBaseline(values: number[]): Baseline {
  if (values.length < 5) {
    return { mean: 0, stddev: 0, sampleSize: values.length };
  }
  const mean = calculateMean(values);
  const stddev = calculateStddev(values, mean);
  return { mean, stddev, sampleSize: values.length };
}

// ─────────────────────────────────────────────────────────────────────────────
// Absolute fallback thresholds
//
// Used when fewer than 5 readings exist for a service (new service, or
// first few minutes of monitoring). These represent "obviously bad" values
// that should alert even without historical context.
// ─────────────────────────────────────────────────────────────────────────────

const FALLBACK_THRESHOLDS = {
  errorRate: 20, // 20%+ error rate with no history → alert
  dbLatency: 500, // 500ms+ DB latency with no history → alert
  cpu: 85, // 85%+ CPU with no history → alert
  responseTime: 1000, // 1000ms+ response time with no history → alert
};

// ─────────────────────────────────────────────────────────────────────────────
// Main export — called by correlationWorker.ts
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Checks whether the incoming metric event is anomalous for this service.
 *
 * Returns both a boolean AND the baselines — the rule engine needs
 * the baselines to build the evidence object (e.g. "baseline 45ms, current 670ms").
 *
 * @param projectId - which project's history to compare against
 * @param data      - the incoming metric event from the demo app
 *
 * @returns {
 *   isAnomalous: true if ANY metric is outside its normal range
 *   baselines:   the computed stats for each metric (passed to ruleEngine)
 * }
 */
export async function checkAnomaly(
  projectId: string,
  data: MetricEvent,
): Promise<{
  isAnomalous: boolean;
  baselines: {
    cpu: Baseline;
    errorRate: Baseline;
    responseTime: Baseline;
    dbLatency: Baseline;
  };
}> {
  // Single DB query — gets newest reading + up to 30 prior historical readings
  const rows = await fetchRecentReadings(projectId, data.serviceName);

  // Exclude the newest reading (being judged) so a spike does not inflate its own baseline
  const historyRows = rows.length > 1 ? rows.slice(1) : [];

  // Compute baseline for each metric from prior historical rows
  const baselines = {
    cpu: toBaseline(historyRows.map((r) => r.cpu)),
    errorRate: toBaseline(historyRows.map((r) => r.errorRate)),
    responseTime: toBaseline(historyRows.map((r) => r.responseTime)),
    dbLatency: toBaseline(historyRows.map((r) => r.dbLatency)),
  };

  // Check each metric against its baseline
  const errAnomalous = isMetricAnomalous(
    data.errorRate,
    baselines.errorRate,
    FALLBACK_THRESHOLDS.errorRate,
  );
  const dbAnomalous = isMetricAnomalous(
    data.dbLatency,
    baselines.dbLatency,
    FALLBACK_THRESHOLDS.dbLatency,
  );
  const cpuAnomalous = isMetricAnomalous(
    data.cpu,
    baselines.cpu,
    FALLBACK_THRESHOLDS.cpu,
  );
  const rtAnomalous = isMetricAnomalous(
    data.responseTime,
    baselines.responseTime,
    FALLBACK_THRESHOLDS.responseTime,
  );

  // Anomalous if ANY metric is outside its normal range
  const isAnomalous =
    errAnomalous || dbAnomalous || cpuAnomalous || rtAnomalous;

  if (isAnomalous) {
    const threshold = (b: Baseline, fallback: number) =>
      b.sampleSize >= 5
        ? (b.mean + 2 * b.stddev).toFixed(1)
        : fallback.toString();

    console.log(
      `[baseline] ⚠️  Anomaly in ${data.serviceName} (project ${projectId.slice(0, 8)}...):`,
      {
        errorRate: `${data.errorRate.toFixed(1)}% (threshold: ${threshold(baselines.errorRate, FALLBACK_THRESHOLDS.errorRate)}%)`,
        dbLatency: `${data.dbLatency.toFixed(0)}ms (threshold: ${threshold(baselines.dbLatency, FALLBACK_THRESHOLDS.dbLatency)}ms)`,
        cpu: `${data.cpu.toFixed(1)}% (threshold: ${threshold(baselines.cpu, FALLBACK_THRESHOLDS.cpu)}%)`,
        responseTime: `${data.responseTime.toFixed(0)}ms`,
      },
    );
  }

  return { isAnomalous, baselines };
}
