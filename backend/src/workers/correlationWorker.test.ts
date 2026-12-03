import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  insertedIncidents: [] as any[],
  emittedEvents: [] as { projectId: string; event: string; payload: any }[],
  suspiciousServices: [{ projectId: "proj-1", serviceName: "checkout-api" }],
  latestMetric: {
    serviceName: "checkout-api",
    cpu: 72,
    errorRate: 35,
    responseTime: 920,
    dbLatency: 680,
  },
  recentIncidents: [] as any[],
  projectName: "Demo Shop",
  memberEmails: ["dev@radix.dev"],
  slackWebhookUrl: null as string | null,
}));

vi.mock("./baselineEngine", () => ({
  checkAnomaly: vi.fn().mockResolvedValue({
    isAnomalous: true,
    baselines: {
      cpu: { mean: 25, stddev: 5, sampleSize: 20 },
      errorRate: { mean: 1, stddev: 0.5, sampleSize: 20 },
      responseTime: { mean: 120, stddev: 20, sampleSize: 20 },
      dbLatency: { mean: 45, stddev: 8, sampleSize: 20 },
    },
  }),
}));

vi.mock("./ruleEngine", () => ({
  runRuleEngine: vi.fn().mockResolvedValue({
    triggered: true,
    matchedRule: "deploy_error_log",
    confidence: "high",
    confidenceScore: 3,
    evidence: {
      recentDeploy: {
        id: "dep-1",
        projectId: "proj-1",
        commitId: "abc1234",
        commitSha: "abc1234567",
        deployedBy: "garv",
        filesChanged: ["src/checkout.ts"],
        timestamp: new Date(),
      },
      metricAnomaly: {
        metric: "errorRate",
        baseline: 1,
        current: 35,
        stddev: 0.5,
      },
      matchedLog: "SQL Timeout: connection pool exhausted",
    },
  }),
}));

vi.mock("./aiSummary", () => ({
  generateAiSummary: vi
    .fn()
    .mockResolvedValue("Checkout errors spiked after commit abc1234."),
}));

vi.mock("../lib/socket", () => ({
  emitToProject: vi.fn((projectId: string, event: string, payload: any) => {
    state.emittedEvents.push({ projectId, event, payload });
  }),
}));

vi.mock("../lib/email", () => ({
  sendIncidentAlert: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../lib/slack", () => ({
  sendSlackAlert: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../db/schema", () => ({
  metrics: { __name: "metrics", projectId: "projectId", serviceName: "serviceName", recordedAt: "recordedAt", errorRate: "errorRate", cpu: "cpu", dbLatency: "dbLatency" },
  incidents: { __name: "incidents", id: "id", projectId: "projectId", serviceName: "serviceName", createdAt: "createdAt" },
  projects: { __name: "projects", id: "id", name: "name" },
  projectMembers: { __name: "projectMembers", projectId: "projectId", userId: "userId" },
  users: { __name: "users", id: "id", email: "email" },
  slackWorkspaceConfig: { __name: "slackWorkspaceConfig", projectId: "projectId", slackWebhookUrl: "slackWebhookUrl" },
}));

vi.mock("../db/index", () => {
  const makeQueryChain = (tableName: string, isDistinct: boolean) => {
    const resolveRows = () => {
      if (isDistinct && tableName === "metrics") return state.suspiciousServices;
      if (tableName === "metrics") return [state.latestMetric];
      if (tableName === "incidents") return state.recentIncidents;
      if (tableName === "projects") return [{ name: state.projectName }];
      if (tableName === "projectMembers")
        return state.memberEmails.map((email) => ({ email }));
      if (tableName === "slackWorkspaceConfig")
        return state.slackWebhookUrl
          ? [{ slackWebhookUrl: state.slackWebhookUrl }]
          : [];
      return [];
    };

    const chain: any = {
      where: vi.fn(() => chain),
      innerJoin: vi.fn(() => chain),
      orderBy: vi.fn(() => chain),
      limit: vi.fn(() => Promise.resolve(resolveRows())),
      then: (onFulfilled: any, onRejected: any) =>
        Promise.resolve(resolveRows()).then(onFulfilled, onRejected),
    };
    return chain;
  };

  return {
    db: {
      selectDistinct: vi.fn(() => ({
        from: vi.fn((t: { __name: string }) => makeQueryChain(t.__name, true)),
      })),
      select: vi.fn(() => ({
        from: vi.fn((t: { __name: string }) => makeQueryChain(t.__name, false)),
      })),
      insert: vi.fn(() => ({
        values: vi.fn((vals: any) => {
          const created = { id: "inc-uuid-0001", ...vals };
          state.insertedIncidents.push(created);
          return {
            returning: vi.fn().mockResolvedValue([{ id: created.id }]),
          };
        }),
      })),
    },
  };
});

import { pollTick } from "./correlationWorker";

describe("correlationWorker.pollTick()", () => {
  beforeEach(() => {
    state.insertedIncidents = [];
    state.emittedEvents = [];
    state.recentIncidents = [];
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("writes an incident and emits incident:new when a suspicious metric matches a rule", async () => {
    await pollTick();

    expect(state.insertedIncidents).toHaveLength(1);
    expect(state.insertedIncidents[0]).toMatchObject({
      projectId: "proj-1",
      serviceName: "checkout-api",
      confidence: "high",
      status: "open",
    });

    expect(state.emittedEvents).toHaveLength(1);
    expect(state.emittedEvents[0]).toMatchObject({
      projectId: "proj-1",
      event: "incident:new",
      payload: {
        incidentId: "inc-uuid-0001",
        serviceName: "checkout-api",
        confidence: "high",
      },
    });
  });

  it("skips creating duplicate incident during cooldown", async () => {
    state.recentIncidents = [{ id: "existing-inc" }];
    await pollTick();

    expect(state.insertedIncidents).toHaveLength(0);
    expect(state.emittedEvents).toHaveLength(0);
  });
});

describe("analyseService() concurrency guard", () => {
  it("creates only one incident when called concurrently for the same service", async () => {
    state.insertedIncidents = [];
    state.emittedEvents = [];
    state.recentIncidents = [];
    const { analyseService } = await import("./correlationWorker");
    const { generateAiSummary } = await import("./aiSummary");
    // Slow LLM: the first call is still waiting when the others start
    (generateAiSummary as any).mockImplementationOnce(
      () => new Promise((r) => setTimeout(() => r("Slow summary."), 50)),
    );

    await Promise.all([
      analyseService("proj-1", "checkout-api"),
      analyseService("proj-1", "checkout-api"),
      analyseService("proj-1", "checkout-api"),
    ]);

    expect(state.insertedIncidents).toHaveLength(1);
    expect(state.emittedEvents).toHaveLength(1);
  });
});
