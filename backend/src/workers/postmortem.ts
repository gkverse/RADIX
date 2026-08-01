import Anthropic from "@anthropic-ai/sdk";
import { db } from "../db/index";
import { incidents, incidentComments } from "../db/schema";
import { eq, asc } from "drizzle-orm";

// =============================================================================
// POSTMORTEM GENERATOR
//
// WHAT IT DOES IN PLAIN TERMS:
//   When an incident is resolved, automatically writes a structured 3-paragraph
//   document: what happened, why it happened, how to prevent it next time.
//   Uses the AI summary + team's investigation comments as source material.
//
// ROLE IN THE SYSTEM:
//   Called by routes/incidents.ts when PATCH /api/incidents/:id/status
//   sets status = 'resolved'.
//
// CRITICAL RULE — ALWAYS CALL WITHOUT AWAIT:
//   generatePostmortem(id).catch(console.error)
//
//   Reason: the engineer clicking "Mark Resolved" must not wait 2 seconds
//   for an AI call to complete before their page updates. The HTTP response
//   goes back immediately. This function runs in the background.
//
//   If this function fails → incident is still resolved → postmortem column
//   stays null → detail page just doesn't show the postmortem section.
//   No crash. No user-visible error. Postmortem is a bonus, not a blocker.
// =============================================================================

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "",
});

// ─────────────────────────────────────────────────────────────────────────────
// Duration helper
// ─────────────────────────────────────────────────────────────────────────────

function getDurationMinutes(
  createdAt: Date | null,
  resolvedAt: Date | null,
): number | null {
  if (!createdAt || !resolvedAt) return null;
  return Math.round(
    (new Date(resolvedAt).getTime() - new Date(createdAt).getTime()) / 60000,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Prompt builder
// ─────────────────────────────────────────────────────────────────────────────

function buildPostmortemPrompt(
  serviceName: string,
  aiSummary: string | null,
  confidence: string,
  durationMinutes: number | null,
  commentMessages: string[],
): string {
  const teamNotes =
    commentMessages.length > 0
      ? commentMessages.map((msg, i) => `${i + 1}. ${msg}`).join("\n")
      : "No team comments were recorded during this incident.";

  return `You are writing a technical postmortem for an engineering team.

Write exactly 3 short paragraphs. Each paragraph has a bold heading.
Be specific and actionable. Do not use vague advice.

REQUIRED FORMAT:
**What Happened**
[2-3 sentences describing the incident factually — what broke, when, impact]

**Why It Happened**
[2-3 sentences explaining the root cause based on the evidence below]

**How To Prevent It**
[2-3 concrete, specific action items — not generic advice like "improve monitoring"]

INCIDENT INFORMATION:
- Service:     ${serviceName}
- Duration:    ${durationMinutes != null ? `${durationMinutes} minutes` : "unknown"}
- Confidence:  ${confidence}
- AI Summary:  ${aiSummary ?? "Not available"}

TEAM NOTES DURING INVESTIGATION:
${teamNotes}

Write the 3-paragraph postmortem now:`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generates and saves an auto-postmortem for a resolved incident.
 *
 * HOW TO CALL THIS — always fire and forget, never await:
 *   generatePostmortem(incidentId).catch(err => console.error('[postmortem]', err))
 *
 * The postmortem text is saved to incidents.postmortem in Supabase.
 * The frontend shows it in a teal box on the incident detail page.
 *
 * @param incidentId - UUID of the incident that was just resolved
 */
export async function generatePostmortem(incidentId: string): Promise<void> {
  try {
    // ── Step 1: Fetch the incident ─────────────────────────────────────────
    const incidentRows = await db
      .select()
      .from(incidents)
      .where(eq(incidents.id, incidentId))
      .limit(1);

    const incident = incidentRows[0];
    if (!incident) {
      console.warn(`[postmortem] Incident ${incidentId} not found — skipping`);
      return;
    }

    // ── Step 2: Fetch all team comments (chronological order) ──────────────
    // Chronological (oldest first) gives Claude the investigation timeline
    const commentRows = await db
      .select({ message: incidentComments.message })
      .from(incidentComments)
      .where(eq(incidentComments.incidentId, incidentId))
      .orderBy(asc(incidentComments.createdAt));

    const commentMessages = commentRows.map((c) => c.message);

    // ── Step 3: Build prompt + call Claude ─────────────────────────────────
    const duration = getDurationMinutes(
      incident.createdAt,
      incident.resolvedAt,
    );
    const prompt = buildPostmortemPrompt(
      incident.serviceName,
      incident.aiSummary,
      incident.confidence,
      duration,
      commentMessages,
    );

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 500, // postmortem needs more tokens than a summary
      messages: [{ role: "user", content: prompt }],
    });

    const block = message.content[0];
    if (block.type !== "text" || !block.text.trim()) {
      console.warn(
        "[postmortem] Claude returned empty response — skipping save",
      );
      return;
    }

    // ── Step 4: Save postmortem back to the incident row ───────────────────
    await db
      .update(incidents)
      .set({
        postmortem: block.text.trim(),
        postmortemGeneratedAt: new Date(),
      })
      .where(eq(incidents.id, incidentId));

    console.log(
      `[postmortem] ✅ Saved for incident ${incidentId.slice(0, 8)}...`,
    );
  } catch (err: any) {
    // Rethrow so the .catch() at the call site can log it
    // The call site uses: generatePostmortem(id).catch(console.error)
    // which means this error gets logged but never crashes the server
    throw new Error(
      `[postmortem] Generation failed for ${incidentId}: ${err.message}`,
    );
  }
}
