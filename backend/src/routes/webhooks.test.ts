import { describe, it, expect, beforeEach, vi } from "vitest";
import express from "express";
import http from "http";
import crypto from "crypto";
import jwt from "jsonwebtoken";

const state = vi.hoisted(() => ({
  projects: [{ id: "proj-1" }],
  memberships: [] as { id: string }[],
  existingDeployments: [] as { id: string }[],
  insertedDeployments: [] as any[],
}));

vi.mock("../db/schema", () => ({
  projects: { __name: "projects", id: "id", repoName: "repoName" },
  projectMembers: { __name: "projectMembers", id: "id", userId: "userId", projectId: "projectId" },
  deployments: { __name: "deployments", id: "id", projectId: "projectId", commitSha: "commitSha", timestamp: "timestamp" },
}));

vi.mock("../db/index", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn((table: { __name: string }) => ({
        where: vi.fn(() => {
          const resolveTable = () => {
            if (table.__name === "projects") return state.projects;
            if (table.__name === "projectMembers") return state.memberships;
            if (table.__name === "deployments") return state.existingDeployments;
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
          const row = { id: "dep-001", ...vals };
          state.insertedDeployments.push(row);
          return [row];
        }),
      })),
    })),
  },
}));

import webhooksRouter from "./webhooks";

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

describe("webhooks routes — security guards", () => {
  const app = express();
  app.use(
    express.json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );
  app.use("/api/webhooks", webhooksRouter);

  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret";
    process.env.GITHUB_WEBHOOK_SECRET = "super-secret-hmac-key";
    state.memberships = [];
    state.existingDeployments = [];
    state.insertedDeployments = [];
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("rejects POST /github with 500 when GITHUB_WEBHOOK_SECRET is missing or dev-secret", async () => {
    process.env.GITHUB_WEBHOOK_SECRET = "dev-secret";
    const res = await sendRequest(app, "POST", "/api/webhooks/github", {}, { ref: "refs/heads/main" });
    expect(res.status).toBe(500);
  });

  it("rejects POST /github with 401 when signature is missing or invalid", async () => {
    const res = await sendRequest(
      app,
      "POST",
      "/api/webhooks/github",
      { "x-github-event": "push" },
      { repository: { full_name: "gkverse/RADIX" }, head_commit: { id: "abc1234" } },
    );
    expect(res.status).toBe(401);
  });

  it("accepts POST /github with valid HMAC-SHA256 signature", async () => {
    const payload = {
      repository: { full_name: "gkverse/RADIX" },
      pusher: { name: "Garv" },
      head_commit: { id: "abc1234567", modified: ["src/index.ts"] },
    };
    const sig =
      "sha256=" +
      crypto
        .createHmac("sha256", "super-secret-hmac-key")
        .update(Buffer.from(JSON.stringify(payload)))
        .digest("hex");

    const res = await sendRequest(
      app,
      "POST",
      "/api/webhooks/github",
      { "x-github-event": "push", "x-hub-signature-256": sig },
      payload,
    );
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: true, deploymentId: "dep-001" });
  });

  it("rejects unauthenticated GET /deployments with 401", async () => {
    const res = await sendRequest(app, "GET", "/api/webhooks/deployments?projectId=proj-1", {});
    expect(res.status).toBe(401);
  });

  it("rejects GET /deployments for non-member with 403", async () => {
    const token = jwt.sign({ userId: "user-1" }, "test-jwt-secret");
    state.memberships = [];
    const res = await sendRequest(app, "GET", "/api/webhooks/deployments?projectId=proj-1", {
      Authorization: `Bearer ${token}`,
    });
    expect(res.status).toBe(403);
  });
});
