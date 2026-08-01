import Anthropic from "@anthropic-ai/sdk";
import type { CorrelationResult } from "../types/index";

// =============================================================================
// AI SUMMARY GENERATOR
//
// WHAT IT DOES IN PLAIN TERMS:
//   Takes the rule engine's structured findings and writes them as a clear
//   2-3 sentence explanation an engineer can read in 5 seconds.
//
// IMPORTANT — WHAT THE AI DOES AND DOESN'T DO:
//   DOES:     Write clear English from the evidence it's given
//   DOESN'T:  Figure out what caused the incident (that's ruleEngine.ts)
//
// ROLE IN THE SYSTEM:
//   correlationWorker.ts
//     → runRuleEngine()      figures out the cause
//     → generateAiSummary()  ← THIS FILE — writes it in English
//     → saves to DB + emits Socket.io
//
// FAILURE HANDLING:
//   2 attempts. If both fail → template-based fallback.
//   Incident creation NEVER depends on this API being available.
// =============================================================================

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "",
});

// ─────────────────────────────────────────────────────────────────────────────
// Fallback template
// ─────────────────────────────────────────────────────────────────────────────

function buildFallbackSummary(result: CorrelationResult): string {
  const { recentDeploy, metricAnomaly, matchedLog } = result.evidence;
  const parts: string[] = [];

  if (metricAnomaly) {
    parts.push(
      `${metricAnomaly.metric} spiked to ${metricAnomaly.current.toFixed(1)}` +
        ` against a baseline of ${metricAnomaly.baseline.toFixed(1)}.`,
    );
  } else {
    parts.push("A service anomaly was detected.");
  }

  if (recentDeploy) {
    const files =
      recentDeploy.filesChanged?.slice(0, 2).join(", ") ?? "unknown files";
    parts.push(
      `A recent deployment by ${recentDeploy.deployedBy} (${files}) is the likely cause.`,
    );
  } else if (matchedLog) {
    parts.push(`Error found in logs: "${matchedLog.substring(0, 100)}".`);
  } else {
    parts.push("No recent deployment found — check external dependencies.");
  }

  if (recentDeploy && matchedLog) {
    parts.push(
      "Check the database queries introduced in the recent deployment first.",
    );
  } else if (recentDeploy) {
    parts.push("Review the recent deployment diff for unintended changes.");
  } else {
    parts.push(
      "Check external dependencies and third-party service status pages.",
    );
  }

  return parts.join(" ");
}

// ─────────────────────────────────────────────────────────────────────────────
// Prompt builder
// ─────────────────────────────────────────────────────────────────────────────

function buildPrompt(result: CorrelationResult): string {
  const { recentDeploy, metricAnomaly, matchedLog } = result.evidence;

  const deployInfo = recentDeploy
    ? `YES — ${recentDeploy.deployedBy} deployed [${recentDeploy.filesChanged?.join(", ") ?? "unknown"}] commit: ${recentDeploy.commitId}`
    : "NONE in the last 10 minutes";

  const metricInfo = metricAnomaly
    ? `${metricAnomaly.metric}: current ${metricAnomaly.current.toFixed(1)} vs baseline ${metricAnomaly.baseline.toFixed(1)} (stddev: ${metricAnomaly.stddev.toFixed(1)})`
    : "Not recorded";

  return `You are writing a concise incident summary for a software engineer.

STRICT FORMAT RULES:
- Write exactly 2-3 sentences. No more.
- Do NOT say "I think", "it seems", "possibly", "might", "could be".
- Be direct. Only state facts from the evidence below.
- Sentence 1: what is failing right now.
- Sentence 2: the likely cause based on the evidence.
- Sentence 3: what the engineer should check first.

EVIDENCE (already analysed — you are only writing the summary):
- Rule matched:      ${result.matchedRule ?? "none"}
- Confidence:        ${result.confidence} (${result.confidenceScore}/3 signals matched)
- Recent deployment: ${deployInfo}
- Metric anomaly:    ${metricInfo}
- Matching log line: ${matchedLog ?? "none"}

Write the 2-3 sentence summary now:`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generates a plain-English incident summary using Claude.
 *
 * The returned string is saved as incident.aiSummary in Supabase and
 * shown at the top of the incident detail page in the dashboard.
 *
 * @param result - the CorrelationResult from runRuleEngine()
 * @returns 2-3 sentence summary — NEVER throws, always returns something
 */
export async function generateAiSummary(
  result: CorrelationResult,
): Promise<string> {
  const prompt = buildPrompt(result);

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const message = await client.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 200,
        messages: [{ role: "user", content: prompt }],
      });

      const block = message.content[0];
      if (block.type === "text" && block.text.trim().length > 0) {
        console.log(`[aiSummary] ✅ Generated on attempt ${attempt}`);
        return block.text.trim();
      }

      console.warn(`[aiSummary] Attempt ${attempt}: empty response`);
    } catch (err: any) {
      console.error(`[aiSummary] Attempt ${attempt} failed:`, err.message);
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }

  console.warn("[aiSummary] Both attempts failed — using fallback template");
  return buildFallbackSummary(result);
}
