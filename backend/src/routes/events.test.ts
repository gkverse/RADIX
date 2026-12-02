import { describe, it, expect, beforeEach, vi } from "vitest";
import express from "express";
import http from "http";
import { hashApiKey } from "../lib/crypto";

const VALID_API_KEY =
  "eip_11111111-1111-1111-1111-111111111111_0123456789abcdef0123456789abcdef";
const VALID_PROJECT_ID = "11111111-1111-1111-1111-111111111111";

const mockState = vi.hoisted(() => ({
  projects: [] as { id: string; apiKeyHash: string }[],
  insertedMetrics: [] as any[],
}));

vi.mock("../lib/redis", () => ({
  default: null,
  getRedisValue: vi.fn().mockResolvedValue(null),
  setRedisValue: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../lib/socket", () => ({
  emitToProject: vi.fn(),
}));

vi.mock("../db/schema", () => ({
  projects: { __name: "projects", id: "id", apiKeyHash: "apiKeyHash" },
  metrics: { __name: "metrics", recordedAt: "recordedAt", projectId: "projectId" },
  logs: { __name: "logs", createdAt: "createdAt", projectId: "projectId" },
}));

vi.mock("../db/index", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn((_cond: any) => ({
          limit: vi.fn(async () => {
            // Look up by current key hash stored in mockState
            return mockState.projects;
          }),
        })),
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
  path: string,
  headers: Record<string, string>,
  body: object,
) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };
  try {
    const res = await fetch(`http://127.0.0.1:${address.port}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    return { status: res.status, body: json };
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe("POST /api/events/metric — API key validation", () => {
  const app = express();
  app.use(express.json());
  app.use("/api/events", eventsRouter);

  beforeEach(() => {
    mockState.projects = [];
    mockState.insertedMetrics = [];
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  it("rejects requests without X-API-Key with 401", async () => {
    const res = await sendRequest(app, "/api/events/metric", {}, {
      serviceName: "checkout",
      cpu: 20,
      errorRate: 1,
      responseTime: 100,
      dbLatency: 40,
    });
    expect(res.status).toBe(401);
  });

  it("rejects malformed or unknown X-API-Key with 401", async () => {
    mockState.projects = []; // DB finds no matching apiKeyHash
    const res = await sendRequest(
      app,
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

  it("accepts a valid X-API-Key and stores the metric with 202", async () => {
    mockState.projects = [
      { id: VALID_PROJECT_ID, apiKeyHash: hashApiKey(VALID_API_KEY) },
    ];
    const res = await sendRequest(
      app,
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
    expect(res.body).toEqual({ queued: true, id: "metric-001" });
    expect(mockState.insertedMetrics).toHaveLength(1);
    expect(mockState.insertedMetrics[0].projectId).toBe(VALID_PROJECT_ID);
  });
});
