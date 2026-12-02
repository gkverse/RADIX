import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  redisAvailable: true,
  addedJobs: [] as { name: string; data: any }[],
  analysed: [] as { projectId: string; serviceName: string }[],
}));

vi.mock("bullmq", () => {
  class MockQueue {
    name: string;
    constructor(name: string) {
      this.name = name;
    }
    on() {
      return this;
    }
    async add(name: string, data: any) {
      state.addedJobs.push({ name, data });
      return { id: "job-1", name, data };
    }
    async close() {}
  }

  class MockWorker {
    name: string;
    processor: any;
    constructor(name: string, processor: any) {
      this.name = name;
      this.processor = processor;
    }
    on() {
      return this;
    }
    async close() {}
  }

  return { Queue: MockQueue, Worker: MockWorker };
});

vi.mock("./redis", () => ({
  getBullMQConnectionOptions: vi.fn(() => ({
    host: "127.0.0.1",
    port: 6379,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  })),
  isRedisAvailable: vi.fn(() => state.redisAvailable),
}));

vi.mock("../workers/correlationWorker", () => ({
  analyseService: vi.fn(async (projectId: string, serviceName: string) => {
    state.analysed.push({ projectId, serviceName });
  }),
}));

vi.mock("../services/emailService", () => ({
  sendIncidentAlert: vi.fn(),
}));

vi.mock("./socket", () => ({
  emitToProject: vi.fn(),
}));

import { addCorrelationJob, processCorrelationJob, closeQueues } from "./queue";

describe("BullMQ correlation pipeline", () => {
  beforeEach(async () => {
    state.redisAvailable = true;
    state.addedJobs = [];
    state.analysed = [];
    await closeQueues();
  });

  it("enqueues correlation job when Redis is available", async () => {
    const queued = await addCorrelationJob({
      projectId: "proj-123",
      serviceName: "ecommerce-api",
      metricId: "m-1",
    });

    expect(queued).toBe(true);
    expect(state.addedJobs).toEqual([
      {
        name: "correlate",
        data: {
          projectId: "proj-123",
          serviceName: "ecommerce-api",
          metricId: "m-1",
        },
      },
    ]);
  });

  it("returns false cleanly when Redis is unavailable", async () => {
    state.redisAvailable = false;
    const queued = await addCorrelationJob({
      projectId: "proj-123",
      serviceName: "ecommerce-api",
    });

    expect(queued).toBe(false);
    expect(state.addedJobs).toHaveLength(0);
  });

  it("processCorrelationJob invokes analyseService(projectId, serviceName)", async () => {
    await processCorrelationJob({
      id: "job-42",
      data: { projectId: "proj-123", serviceName: "ecommerce-api", metricId: "m-1" },
    });

    expect(state.analysed).toEqual([
      { projectId: "proj-123", serviceName: "ecommerce-api" },
    ]);
  });
});
