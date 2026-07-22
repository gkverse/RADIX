import { db } from "../db/index";
import { deployments, logs } from "../db/schema";
import { eq, gte, desc, and } from "drizzle-orm";
import type {
  Deployment,
  LogEntry,
  MetricEvent,
  Baseline,
  CorrelationResult,
  Evidence,
  ConfidenceLevel,
} from "../types/index";

// =============================================================================
// CORRELATION RULE ENGINE
//
// WHAT IT DOES IN PLAIN TERMS:
//   The detective. Runs 8 rules to figure out WHY a metric anomaly happened.
//   Each rule looks at a specific combination of signals:
//     - Was there a recent deployment? (last 10 minutes)
//     - Did a metric spike vs its baseline?
//     - Did any log line match a known error keyword?
//
// ROLE IN THE SYSTEM:
//   Called by correlationWorker.ts AFTER baselineEngine confirms anomaly.
//
// CONFIDENCE SCORING — simple count of matched signals:
//   3 signals matched → HIGH   (very likely this caused it)
//   2 signals matched → MEDIUM (probably this caused it)
//   1 signal matched  → LOW    (one clue, needs investigation)
//   0 signals matched → NONE   (anomaly detected but no explanation found)
//
// IMPORTANT: This is rule-based logic, NOT machine learning.
//   Every decision is explainable: "these 3 specific conditions were true."
//   This is intentional — explainability is a feature, not a limitation.
// =============================================================================

// ─────────────────────────────────────────────────────────────────────────────
// Keyword lists
//
// LOG_KEYWORDS:      general error patterns that suggest something broke
// EXTERNAL_KEYWORDS: patterns suggesting a third-party service failed
//                    (used by Rule 5 to distinguish "our code" vs "their service")
// ─────────────────────────────────────────────────────────────────────────────

const LOG_KEYWORDS: string[] = [
  "timeout",
  "slow query",
  "connection pool",
  "oom",
  "out of memory",
  "econnrefused",
  "circuit breaker",
  "503",
  "deadlock",
  "lock wait timeout",
];

const EXTERNAL_KEYWORDS: string[] = [
  "econnrefused",
  "upstream",
  "gateway",
  "503",
  "external service",
  "third party",
  "payment gateway",
];

// How far back to look for "recent" deployments
const DEPLOY_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

// ─────────────────────────────────────────────────────────────────────────────
// Database queries
// ─────────────────────────────────────────────────────────────────────────────

async function fetchRecentDeployments(
  projectId: string,
  windowMs: number,
): Promise<Deployment[]> {
  const since = new Date(Date.now() - windowMs);
  return db
    .select()
    .from(deployments)
    .where(
      and(
        eq(deployments.projectId, projectId),
        gte(deployments.timestamp, since),
      ),
    )
    .orderBy(desc(deployments.timestamp)) as Promise<Deployment[]>;
}

async function fetchRecentLogs(
  projectId: string,
  windowMinutes: number,
): Promise<LogEntry[]> {
  const since = new Date(Date.now() - windowMinutes * 60 * 1000);
  return db
    .select()
    .from(logs)
    .where(and(eq(logs.projectId, projectId), gte(logs.createdAt, since)))
    .orderBy(desc(logs.createdAt))
    .limit(50) as Promise<LogEntry[]>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure helper functions — exported so ruleEngine.test.ts can test them
// directly without needing any database connection
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Searches log messages for any keyword match.
 * Returns the FULL log message (not just the keyword) because the incident
 * detail page shows the actual log line to the engineer.
 * Returns null if no keyword found in any log.
 */
export function findLogMatch(
  logRows: LogEntry[],
  keywords: string[],
): string | null {
  for (const log of logRows) {
    const msgLower = log.message.toLowerCase();
    const matched = keywords.some((kw) => msgLower.includes(kw.toLowerCase()));
    if (matched) return log.message;
  }
  return null;
}

/**
 * Converts a numeric signal count to a confidence label.
 * The count is simply "how many of the 3 signal types were present."
 */
export function scoreToConfidence(score: number): ConfidenceLevel {
  if (score >= 3) return "high";
  if (score >= 2) return "medium";
  if (score >= 1) return "low";
  return "none";
}

/**
 * Checks whether a value is anomalous against a rolling baseline.
 *
 * Uses mean + 2×stddev when enough history exists (5+ readings).
 * Falls back to an absolute threshold for new services with little history.
 */
export function isAnomaly(
  current: number,
  baseline: Baseline,
  absoluteFallback: number,
): boolean {
  if (baseline.sampleSize < 5) return current > absoluteFallback;
  return current > baseline.mean + 2 * baseline.stddev;
}

/**
 * Builds the CorrelationResult object.
 * Centralises the scoring logic so each rule doesn't duplicate it.
 */
function buildResult(
  matchedRule: string | null,
  score: number,
  evidence: Evidence,
): CorrelationResult {
  return {
    triggered: score > 0,
    matchedRule,
    confidenceScore: score,
    confidence: scoreToConfidence(score),
    evidence,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// The 8 Rules
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Runs all 8 rules in priority order (highest confidence first).
 * Returns as soon as the first matching rule is found.
 *
 * @param projectId   - which project to investigate
 * @param data        - the incoming metric event that triggered this analysis
 * @param errBaseline - rolling baseline for error rate (from baselineEngine)
 * @param dbBaseline  - rolling baseline for DB latency (from baselineEngine)
 */
export async function runRuleEngine(
  projectId: string,
  data: MetricEvent,
  errBaseline: Baseline,
  dbBaseline: Baseline,
): Promise<CorrelationResult> {
  // Fetch signals from DB — one batch per signal type
  const [recentDeployments, recentLogs] = await Promise.all([
    fetchRecentDeployments(projectId, DEPLOY_WINDOW_MS),
    fetchRecentLogs(projectId, 5),
  ]);

  const recentDeploy = recentDeployments[0] ?? null; // most recent deploy
  const deployCount = recentDeployments.length; // for Rule 7
  const logMatch = findLogMatch(recentLogs, LOG_KEYWORDS);
  const externalMatch = findLogMatch(recentLogs, EXTERNAL_KEYWORDS);

  // Is each metric anomalous right now?
  const errSpiking = isAnomaly(data.errorRate, errBaseline, 20);
  const dbSpiking = isAnomaly(data.dbLatency, dbBaseline, 500);
  const cpuSpiking = data.cpu > 85;

  // Pre-build evidence objects to avoid repeating them in every rule
  const errAnomalyEv = {
    metric: "errorRate",
    baseline: errBaseline.mean,
    current: data.errorRate,
    stddev: errBaseline.stddev,
  };
  const dbAnomalyEv = {
    metric: "dbLatency",
    baseline: dbBaseline.mean,
    current: data.dbLatency,
    stddev: dbBaseline.stddev,
  };
  const cpuAnomalyEv = {
    metric: "cpu",
    baseline: 30, // approximate — CPU baseline is less meaningful
    current: data.cpu,
    stddev: 10,
  };

  // ── RULE 1 ────────────────────────────────────────────────────────────────
  // Deploy + error spike + log match → all 3 signals → HIGH confidence
  // "Someone deployed code, errors spiked, and logs show a matching error"
  if (recentDeploy && errSpiking && logMatch) {
    return buildResult("deploy_error_log", 3, {
      recentDeploy,
      metricAnomaly: errAnomalyEv,
      matchedLog: logMatch,
    });
  }

  // ── RULE 2 ────────────────────────────────────────────────────────────────
  // Deploy + DB latency spike + log match → all 3 signals → HIGH confidence
  // "Deploy introduced a slow database query"
  if (recentDeploy && dbSpiking && logMatch) {
    return buildResult("deploy_db_log", 3, {
      recentDeploy,
      metricAnomaly: dbAnomalyEv,
      matchedLog: logMatch,
    });
  }

  // ── RULE 3 ────────────────────────────────────────────────────────────────
  // Deploy + error spike (no log match) → 2 signals → MEDIUM confidence
  // "Deploy likely introduced a bug but we don't have log evidence"
  if (recentDeploy && errSpiking) {
    return buildResult("deploy_error", 2, {
      recentDeploy,
      metricAnomaly: errAnomalyEv,
      matchedLog: null,
    });
  }

  // ── RULE 4 ────────────────────────────────────────────────────────────────
  // Deploy + CPU spike → 2 signals → MEDIUM confidence
  // "Deploy may have introduced a memory leak or expensive computation"
  if (recentDeploy && cpuSpiking) {
    return buildResult("deploy_cpu", 2, {
      recentDeploy,
      metricAnomaly: cpuAnomalyEv,
      matchedLog: null,
    });
  }

  // ── RULE 5 ────────────────────────────────────────────────────────────────
  // No deploy + error spike + external keyword in logs → LOW confidence
  // "A third-party service (payment gateway, external API) appears to be down"
  if (!recentDeploy && errSpiking && externalMatch) {
    return buildResult("external_dependency", 1, {
      recentDeploy: null,
      metricAnomaly: errAnomalyEv,
      matchedLog: externalMatch,
    });
  }

  // ── RULE 6 ────────────────────────────────────────────────────────────────
  // No deploy + CPU spike but errors are still normal → LOW confidence
  // "Traffic surge — CPU is high but the service is still handling requests"
  if (!recentDeploy && cpuSpiking && !errSpiking) {
    return buildResult("traffic_surge", 1, {
      recentDeploy: null,
      metricAnomaly: cpuAnomalyEv,
      matchedLog: null,
    });
  }

  // ── RULE 7 ────────────────────────────────────────────────────────────────
  // Multiple deploys in last 10 min + error spike → LOW confidence
  // "Multiple changes at once — can't isolate which one caused this"
  if (deployCount > 1 && errSpiking) {
    return buildResult("multiple_deploys", 1, {
      recentDeploy,
      metricAnomaly: errAnomalyEv,
      matchedLog: null,
    });
  }

  // ── RULE 8 (implicit) ─────────────────────────────────────────────────────
  // Nothing matched — anomaly is real but we have no explanation
  // triggered: false → correlationWorker will NOT create an incident
  // A raw alert will be logged instead
  return buildResult(null, 0, {
    recentDeploy: null,
    metricAnomaly: null,
    matchedLog: null,
  });
}
