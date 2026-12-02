import { describe, it, expect, beforeEach, vi } from "vitest";
import express from "express";
import http from "http";
import jwt from "jsonwebtoken";
import { hashApiKey } from "../lib/crypto";

const VALID_API_KEY =
  "eip_11111111-1111-1111-1111-111111111111_0123456789abcdef0123456789abcdef";
const VALID_PROJECT_ID = "11111111-1111-1111-1111-111111111111";

const mockState = vi.hoisted(() => ({
  projects: [] as { id: string; apiKeyHash: string }[],
  memberships: [] as { id: string }[],
  metricsRows: [] as any[],
  insertedMetrics: [] as any[],
  enqueuedJobs: [] as any[],
}));

vi.mock("../lib/redis", () => ({
  default: null,
  getRedisValue: vi.fn().mockResolvedValue(null),
  setRedisValue: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../lib/queue", () => ({
  addCorrelationJob: vi.fn(async (data: any) => {
    mockState.enqueuedJobs.push(data);
    return true;
  }),
}));

vi.mock("../lib/socket", () => ({
  emitToProject: vi.fn(),
}));

vi.mock("../db/schema", () => ({
  projects: { __name: "projects", id: "id", apiKeyHash: "apiKeyHash" },
  projectMembers: { __name: "projectMembers", id: "id", userId: "userId", projectId: "projectId" },
  metrics: { __name: "metrics", recordedAt: "recordedAt", projectId: "projectId" },
  logs: { __name: "logs", createdAt: "createdAt", projectId: "projectId" },
}));

vi.mock("../db/index", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn((table: { __name: string }) => ({
        where: vi.fn(() => {
          const resolveTable = () => {
            if (table.__name === "projects") return mockState.projects;
            if (table.__name === "projectMembers") return mockState.memberships;
            if (table.__name === "metrics") return mockState.metricsRows;
            return [];
          };
          return {
            limit: vi.fn(async () => resolveTable()),
            orderBy: vi.fn(() => ({
              limit: vi.fn(async () => resolveTable()),
            })),
          };
        }),
      })),
    })),
    insert: vi.fn(() => ({
      values: vi.fn((vals: any) => ({
        returning: vi.fn(async () => {
          const row = { id: "metric-001", ...vals };
          mockState.insertedMetrics.push(row);
          return [row];
        }),
      })),
    })),
  },
}));

import eventsRouter from "./events";

async function sendRequest(
  app: express.Express,
  method: "GET" | "POST",
  path: string,
  headers: Record<string, string>,
  body?: object,
) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };
  try {
    const res = await fetch(`http://127.0.0.1:${address.port}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...headers },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const json = await res.json();
    return { status: res.status, body: json };
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe("events routes — API key validation & auth guards", () => {
  const app = express();
  app.use(express.json());
  app.use("/api/events", eventsRouter);

  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret";
    mockState.projects = [];
    mockState.memberships = [];
    mockState.metricsRows = [];
    mockState.insertedMetrics = [];
    mockState.enqueuedJobs = [];
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  it("rejects POST /metric without X-API-Key with 401", async () => {
    const res = await sendRequest(app, "POST", "/api/events/metric", {}, {
      serviceName: "checkout",
      cpu: 20,
      errorRate: 1,
      responseTime: 100,
      dbLatency: 40,
    });
    expect(res.status).toBe(401);
  });

  it("rejects malformed or unknown X-API-Key with 401", async () => {
    mockState.projects = [];
    const res = await sendRequest(
      app,
      "POST",
      "/api/events/metric",
      { "x-api-key": "eip_11111111-1111-1111-1111-111111111111_wrongkey" },
      {
        serviceName: "checkout",
        cpu: 20,
        errorRate: 1,
        responseTime: 100,
        dbLatency: 40,
      },
    );
    expect(res.status).toBe(401);
    expect(mockState.insertedMetrics).toHaveLength(0);
  });

  it("accepts a valid X-API-Key and enqueues correlation job with 202", async () => {
    mockState.projects = [
      { id: VALID_PROJECT_ID, apiKeyHash: hashApiKey(VALID_API_KEY) },
    ];
    const res = await sendRequest(
      app,
      "POST",
      "/api/events/metric",
      { "x-api-key": VALID_API_KEY },
      {
        serviceName: "checkout",
        cpu: 32,
        errorRate: 2.5,
        responseTime: 140,
        dbLatency: 48,
      },
    );
    expect(res.status).toBe(202);
    expect(res.body).toEqual({ queued: true, accepted: true, id: "metric-001" });
    expect(mockState.insertedMetrics).toHaveLength(1);
    expect(mockState.enqueuedJobs).toEqual([
      {
        projectId: VALID_PROJECT_ID,
        serviceName: "checkout",
        metricId: "metric-001",
      },
    ]);
  });

  it("rejects unauthenticated GET /metrics with 401", async () => {
    const res = await sendRequest(app, "GET", `/api/events/metrics?projectId=${VALID_PROJECT_ID}`, {});
    expect(res.status).toBe(401);
  });

  it("rejects GET /metrics without projectId with 400", async () => {
    const token = jwt.sign({ userId: "user-1" }, "test-jwt-secret");
    const res = await sendRequest(app, "GET", "/api/events/metrics", {
      Authorization: `Bearer ${token}`,
    });
    expect(res.status).toBe(400);
  });

  it("rejects GET /metrics for non-member with 403", async () => {
    const token = jwt.sign({ userId: "user-1" }, "test-jwt-secret");
    mockState.memberships = [];
    const res = await sendRequest(
      app,
      "GET",
      `/api/events/metrics?projectId=${VALID_PROJECT_ID}`,
      { Authorization: `Bearer ${token}` },
    );
    expect(res.status).toBe(403);
  });
});
