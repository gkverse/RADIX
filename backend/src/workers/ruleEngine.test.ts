import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  findLogMatch,
  scoreToConfidence,
  isAnomaly,
  runRuleEngine,
} from "./ruleEngine";
import type { LogEntry, Baseline, MetricEvent } from "../types/index";

// =============================================================================
// DATABASE MOCKS
//
// These two vi.mock() calls run BEFORE any test. They replace the real
// database imports with fake versions so:
//   1. No real network connection to Supabase is made
//   2. Tests run completely offline and instantly
//   3. We control exactly what "data from the DB" looks like in each test
//
// HOW THE CHAIN MOCK WORKS:
//   Real Drizzle: db.select().from(table).where(...).orderBy(...).limit(n)
//   Each method returns an object with the next method on it.
//   Our mock mirrors this chain — each method returns the next mock,
//   until .limit() which returns a Promise resolving to [] (empty array).
//
//   This means fetchRecentDeployments() and fetchRecentLogs() both return []
//   in every test that doesn't override this behaviour.
// =============================================================================

vi.mock("../db/index", () => ({
  db: {
    select: vi.fn().mockImplementation(() => ({
      from: vi.fn().mockImplementation(() => ({
        where: vi.fn().mockImplementation(() => ({
          orderBy: vi.fn().mockImplementation(() => ({
            limit: vi.fn().mockResolvedValue([]), // ← always returns empty array
          })),
        })),
      })),
    })),
  },
}));

// Mock the schema — ruleEngine.ts imports { deployments, logs } from here.
// The values don't matter since db.select() is fully mocked above.
// We just need the imports to resolve without error.
vi.mock("../db/schema", () => ({
  deployments: { projectId: "projectId", timestamp: "timestamp" },
  logs: { projectId: "projectId", createdAt: "createdAt" },
}));

// ─────────────────────────────────────────────────────────────────────────────
// Silence console output during tests
// ─────────────────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.spyOn(console, "debug").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

// ─────────────────────────────────────────────────────────────────────────────
// Shared test data
// ─────────────────────────────────────────────────────────────────────────────

const SQL_TIMEOUT_LOG: LogEntry = {
  id: "log-001",
  projectId: "project-001",
  message: "SQL Timeout: connection pool exhausted in checkout query",
  level: "error",
  createdAt: new Date(),
};

const EXTERNAL_LOG: LogEntry = {
  id: "log-002",
  projectId: "project-001",
  message: "ECONNREFUSED: payment gateway unreachable at api.stripe.com:443",
  level: "error",
  createdAt: new Date(),
};

const INFO_LOG: LogEntry = {
  id: "log-003",
  projectId: "project-001",
  message: "User logged in successfully",
  level: "info",
  createdAt: new Date(),
};

// Baseline with enough history — threshold = 2 + (2×1) = 4%
const GOOD_BASELINE: Baseline = { mean: 2, stddev: 1, sampleSize: 30 };

// Baseline with not enough history — falls back to absolute threshold
const THIN_BASELINE: Baseline = { mean: 0, stddev: 0, sampleSize: 2 };

const SPIKING_METRIC: MetricEvent = {
  serviceName: "ecommerce-api",
  cpu: 91,
  errorRate: 35,
  responseTime: 900,
  dbLatency: 700,
};

const NORMAL_METRIC: MetricEvent = {
  serviceName: "ecommerce-api",
  cpu: 25,
  errorRate: 1.5,
  responseTime: 110,
  dbLatency: 42,
};

const CPU_ONLY_METRIC: MetricEvent = {
  serviceName: "ecommerce-api",
  cpu: 92, // high
  errorRate: 2, // normal
  responseTime: 150,
  dbLatency: 45,
};

// ─────────────────────────────────────────────────────────────────────────────
// Tests for findLogMatch()
// ─────────────────────────────────────────────────────────────────────────────

describe("findLogMatch()", () => {
  it("returns the full log message when a keyword matches", () => {
    const result = findLogMatch([SQL_TIMEOUT_LOG], ["timeout"]);
    expect(result).toBe(SQL_TIMEOUT_LOG.message);
  });

  it("is case-insensitive", () => {
    const result = findLogMatch([SQL_TIMEOUT_LOG], ["TIMEOUT"]);
    expect(result).toBe(SQL_TIMEOUT_LOG.message);
  });

  it("returns null when no keywords match", () => {
    const result = findLogMatch(
      [SQL_TIMEOUT_LOG],
      ["ECONNREFUSED", "upstream"],
    );
    expect(result).toBeNull();
  });

  it("returns null for an empty log array", () => {
    expect(findLogMatch([], ["timeout"])).toBeNull();
  });

  it("returns the FIRST matching log when multiple logs match", () => {
    const result = findLogMatch([SQL_TIMEOUT_LOG, EXTERNAL_LOG], ["timeout"]);
    expect(result).toBe(SQL_TIMEOUT_LOG.message);
  });

  it("skips non-matching logs and finds the match further in the list", () => {
    const result = findLogMatch([INFO_LOG, SQL_TIMEOUT_LOG], ["timeout"]);
    expect(result).toBe(SQL_TIMEOUT_LOG.message);
  });

  it("returns null when only info/warn logs exist and keywords are for errors", () => {
    expect(findLogMatch([INFO_LOG], ["timeout", "deadlock"])).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Tests for scoreToConfidence()
// ─────────────────────────────────────────────────────────────────────────────

describe("scoreToConfidence()", () => {
  it('returns "high" for score 3', () =>
    expect(scoreToConfidence(3)).toBe("high"));
  it('returns "medium" for score 2', () =>
    expect(scoreToConfidence(2)).toBe("medium"));
  it('returns "low" for score 1', () =>
    expect(scoreToConfidence(1)).toBe("low"));
  it('returns "none" for score 0', () =>
    expect(scoreToConfidence(0)).toBe("none"));
});

// ─────────────────────────────────────────────────────────────────────────────
// Tests for isAnomaly()
// ─────────────────────────────────────────────────────────────────────────────

describe("isAnomaly()", () => {
  it("returns true when current exceeds mean + 2×stddev", () => {
    expect(isAnomaly(5, GOOD_BASELINE, 20)).toBe(true);
  });

  it("returns false when current is within normal range", () => {
    expect(isAnomaly(3, GOOD_BASELINE, 20)).toBe(false);
  });

  it("returns false when current is exactly at the threshold", () => {
    expect(isAnomaly(4, GOOD_BASELINE, 20)).toBe(false);
  });

  it("uses absolute fallback when sample size < 5", () => {
    expect(isAnomaly(25, THIN_BASELINE, 20)).toBe(true);
    expect(isAnomaly(15, THIN_BASELINE, 20)).toBe(false);
  });

  it("absolute fallback: value exactly at threshold is NOT anomalous", () => {
    expect(isAnomaly(20, THIN_BASELINE, 20)).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Tests for runRuleEngine()
//
// The DB mock above makes fetchRecentDeployments and fetchRecentLogs
// return [] (empty arrays) in every test. This means:
//   - recentDeploy will always be null
//   - recentLogs will always be []
//   - logMatch and externalMatch will always be null
//   - deployCount will always be 0
//
// Given those conditions, only Rules 6 and 8 can fire:
//   Rule 6: no deploy + CPU spike + no error spike → traffic_surge LOW
//   Rule 8: nothing matches → triggered: false
//
// All other rules require deploy or log data that the mock doesn't provide.
// Those are tested in the "needs real DB" section below (it.skip).
// ─────────────────────────────────────────────────────────────────────────────

describe("runRuleEngine() — runs offline (DB mocked to return [])", () => {
  it("Rule 8: normal metric → triggered: false, confidence: none", async () => {
    const result = await runRuleEngine(
      "project-001",
      NORMAL_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.triggered).toBe(false);
    expect(result.confidence).toBe("none");
    expect(result.confidenceScore).toBe(0);
    expect(result.matchedRule).toBeNull();
  });

  it("Rule 8: anomalous metric + no DB signals → triggered: false", async () => {
    // Metrics are clearly spiking but DB returns no deployments and no logs
    // → no rule can fire without evidence → Rule 8 implicit
    const result = await runRuleEngine(
      "project-001",
      SPIKING_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.triggered).toBe(false);
    expect(result.confidence).toBe("none");
  });

  it("Rule 6: CPU spike, normal errors, no deploy → traffic_surge, LOW", async () => {
    // Rule 6: "no deploy + CPU > 85 + errors NOT spiking"
    // This fires without needing any DB data — just the metric values
    const result = await runRuleEngine(
      "project-001",
      CPU_ONLY_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.triggered).toBe(true);
    expect(result.matchedRule).toBe("traffic_surge");
    expect(result.confidence).toBe("low");
    expect(result.confidenceScore).toBe(1);
    expect(result.evidence.recentDeploy).toBeNull();
    expect(result.evidence.matchedLog).toBeNull();
    expect(result.evidence.metricAnomaly?.metric).toBe("cpu");
  });

  it("always returns a CorrelationResult with all required fields", async () => {
    const result = await runRuleEngine(
      "project-001",
      NORMAL_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result).toHaveProperty("triggered");
    expect(result).toHaveProperty("matchedRule");
    expect(result).toHaveProperty("confidence");
    expect(result).toHaveProperty("confidenceScore");
    expect(result).toHaveProperty("evidence");
    expect(result.evidence).toHaveProperty("recentDeploy");
    expect(result.evidence).toHaveProperty("metricAnomaly");
    expect(result.evidence).toHaveProperty("matchedLog");
  });

  it("confidenceScore is always between 0 and 3", async () => {
    const result = await runRuleEngine(
      "project-001",
      SPIKING_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(result.confidenceScore).toBeLessThanOrEqual(3);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Tests for Rules 1-5 and 7
// SKIPPED — these need the DB mock to return real-looking deploy/log data
//
// HOW TO UNSKIP:
//   Change the vi.mock('../db/index') above so .limit() returns
//   test data instead of [] for specific tests.
//   Then change it.skip → it and run npm test.
// ─────────────────────────────────────────────────────────────────────────────

describe("runRuleEngine() — skipped (needs DB mock with data)", () => {
  it.skip("Rule 1: deploy + error spike + log → HIGH (3/3)", async () => {
    const result = await runRuleEngine(
      "project-001",
      SPIKING_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.triggered).toBe(true);
    expect(result.matchedRule).toBe("deploy_error_log");
    expect(result.confidence).toBe("high");
    expect(result.confidenceScore).toBe(3);
    expect(result.evidence.recentDeploy).not.toBeNull();
    expect(result.evidence.matchedLog).not.toBeNull();
  });

  it.skip("Rule 3: deploy + error spike, no log → MEDIUM (2/3)", async () => {
    const result = await runRuleEngine(
      "project-001",
      SPIKING_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.matchedRule).toBe("deploy_error");
    expect(result.confidence).toBe("medium");
    expect(result.confidenceScore).toBe(2);
    expect(result.evidence.matchedLog).toBeNull();
  });

  it.skip("Rule 4: deploy + CPU spike → MEDIUM (2/3)", async () => {
    const result = await runRuleEngine(
      "project-001",
      CPU_ONLY_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.matchedRule).toBe("deploy_cpu");
    expect(result.confidence).toBe("medium");
    expect(result.confidenceScore).toBe(2);
  });

  it.skip("Rule 5: no deploy + external log → LOW (1/3)", async () => {
    const result = await runRuleEngine(
      "project-001",
      SPIKING_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.matchedRule).toBe("external_dependency");
    expect(result.confidence).toBe("low");
    expect(result.evidence.recentDeploy).toBeNull();
  });

  it.skip("Rule 7: multiple deploys → LOW (1/3)", async () => {
    const result = await runRuleEngine(
      "project-001",
      SPIKING_METRIC,
      GOOD_BASELINE,
      GOOD_BASELINE,
    );
    expect(result.matchedRule).toBe("multiple_deploys");
    expect(result.confidence).toBe("low");
  });
});
