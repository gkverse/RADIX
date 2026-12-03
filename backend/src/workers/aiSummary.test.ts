import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { generateAiSummary } from "./aiSummary";
import { cleanSummary } from "../lib/llm";
import type { CorrelationResult } from "../types/index";

const RESULT = {
  triggered: true,
  matchedRule: "deploy_error_log",
  confidence: "high",
  confidenceScore: 3,
  evidence: {
    recentDeploy: { deployedBy: "dev", filesChanged: ["PaymentService.ts"], commitId: "abc123" },
    metricAnomaly: { metric: "errorRate", baseline: 1.5, current: 35, stddev: 0.8 },
    matchedLog: "SQL Timeout: connection pool exhausted",
  },
} as unknown as CorrelationResult;

describe("generateAiSummary (Hugging Face)", () => {
  const OLD_KEY = process.env.HUGGING_FACE_API_KEY;
  beforeEach(() => { vi.restoreAllMocks(); });
  afterEach(() => { process.env.HUGGING_FACE_API_KEY = OLD_KEY; });

  it("uses the template fallback when no API key is set", async () => {
    delete process.env.HUGGING_FACE_API_KEY;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const out = await generateAiSummary(RESULT);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(out).toContain("errorRate spiked to 35.0");
  });

  it("returns the model text when the API succeeds", async () => {
    process.env.HUGGING_FACE_API_KEY = "hf_test";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "Checkout is failing after the deploy." } }] }), { status: 200 }),
    );
    expect(await generateAiSummary(RESULT)).toBe("Checkout is failing after the deploy.");
  });

  it("falls back to the template when the API keeps failing", async () => {
    process.env.HUGGING_FACE_API_KEY = "hf_test";
    vi.useFakeTimers();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("busy", { status: 503 }));
    const p = generateAiSummary(RESULT);
    await vi.advanceTimersByTimeAsync(2500);
    const out = await p;
    vi.useRealTimers();
    expect(out).toContain("errorRate spiked to 35.0");
  });
});

describe("cleanSummary", () => {
  it("strips labels and think tags", () => {
    expect(cleanSummary("<think>x</think>Summary: Service is down.")).toBe("Service is down.");
  });
  it("caps very long output at a sentence boundary", () => {
    const long = "Sentence one is here and fine. ".repeat(40);
    const out = cleanSummary(long, 200);
    expect(out.length).toBeLessThanOrEqual(200);
    expect(out.endsWith(".")).toBe(true);
  });
});
