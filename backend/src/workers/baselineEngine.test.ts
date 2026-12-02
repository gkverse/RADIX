import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  rows: [] as { cpu: number; errorRate: number; responseTime: number; dbLatency: number }[],
}));

vi.mock("../db/schema", () => ({
  metrics: {
    __name: "metrics",
    projectId: "projectId",
    serviceName: "serviceName",
    recordedAt: "recordedAt",
    cpu: "cpu",
    errorRate: "errorRate",
    responseTime: "responseTime",
    dbLatency: "dbLatency",
  },
}));

vi.mock("../db/index", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          orderBy: vi.fn(() => ({
            limit: vi.fn(async () => state.rows),
          })),
        })),
      })),
    })),
  },
}));

import { checkAnomaly } from "./baselineEngine";

describe("baselineEngine.checkAnomaly()", () => {
  beforeEach(() => {
    state.rows = [];
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  it("excludes the newest reading from baseline calculation so spikes do not pollute their own baseline", async () => {
    // Newest row (index 0) is the spike; rows 1..6 are healthy history
    state.rows = [
      { cpu: 75, errorRate: 35, responseTime: 900, dbLatency: 670 },
      { cpu: 25, errorRate: 1.0, responseTime: 110, dbLatency: 45 },
      { cpu: 26, errorRate: 1.1, responseTime: 115, dbLatency: 44 },
      { cpu: 24, errorRate: 0.9, responseTime: 105, dbLatency: 46 },
      { cpu: 25, errorRate: 1.0, responseTime: 112, dbLatency: 45 },
      { cpu: 26, errorRate: 1.2, responseTime: 118, dbLatency: 47 },
      { cpu: 24, errorRate: 0.8, responseTime: 108, dbLatency: 43 },
    ];

    const res = await checkAnomaly("proj-1", {
      serviceName: "ecommerce-api",
      cpu: 75,
      errorRate: 35,
      responseTime: 900,
      dbLatency: 670,
    });

    expect(res.isAnomalous).toBe(true);
    expect(res.baselines.errorRate.sampleSize).toBe(6);
    expect(res.baselines.errorRate.mean).toBeCloseTo(1.0, 2);
    expect(res.baselines.dbLatency.mean).toBeCloseTo(45.0, 2);
  });

  it("detects CPU-only spike via fallback or baseline even when errorRate is normal", async () => {
    state.rows = [
      { cpu: 93, errorRate: 1.5, responseTime: 320, dbLatency: 48 },
      { cpu: 24, errorRate: 1.4, responseTime: 110, dbLatency: 44 },
      { cpu: 25, errorRate: 1.5, responseTime: 112, dbLatency: 45 },
      { cpu: 26, errorRate: 1.6, responseTime: 114, dbLatency: 46 },
      { cpu: 25, errorRate: 1.5, responseTime: 111, dbLatency: 45 },
      { cpu: 24, errorRate: 1.4, responseTime: 109, dbLatency: 44 },
    ];

    const res = await checkAnomaly("proj-1", {
      serviceName: "ecommerce-api",
      cpu: 93,
      errorRate: 1.5,
      responseTime: 320,
      dbLatency: 48,
    });

    expect(res.isAnomalous).toBe(true);
    expect(res.baselines.cpu.mean).toBeCloseTo(24.8, 1);
  });
});
