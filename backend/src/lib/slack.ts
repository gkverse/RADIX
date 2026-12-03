import type { ConfidenceLevel } from "../types/index";

// =============================================================================
// SLACK NOTIFICATION SERVICE
//
// WHAT IT DOES IN PLAIN TERMS:
//   Sends a formatted incident alert to a Slack channel the moment an
//   incident is detected. Engineers get pinged where they already are
//   instead of having to watch the dashboard.
//
// HOW SLACK INCOMING WEBHOOKS WORK:
//   1. User goes to Project Settings → pastes Slack webhook URL
//   2. URL is saved to slack_workspace_config table in Supabase
//   3. When correlationWorker creates an incident, it queries that table
//   4. If a URL exists for this project, it calls sendSlackAlert()
//   5. This function POSTs a JSON message to the URL
//   6. Slack posts it to the configured channel automatically
//
// NO SDK NEEDED:
//   Slack Incoming Webhooks just need a POST request.
//   We use Node's built-in fetch() — no extra package required.
//
// SETUP:
//   In Slack: Apps → Incoming Webhooks → Add New Webhook → pick channel
//   Copy the URL → paste into Project Settings on the EIP dashboard
//   The route handler saves it to slack_workspace_config
// =============================================================================

// Colour-coded left stripe on the Slack message card
// Makes it immediately obvious how serious the incident is
const CONFIDENCE_COLORS: Record<ConfidenceLevel, string> = {
  high: "#16a34a", // green  — strong evidence, likely correct
  medium: "#d97706", // amber  — moderate evidence
  low: "#ea580c", // orange — weak evidence, investigate manually
  none: "#6b7280", // gray   — anomaly detected, no clear cause
};

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  high: "🟢 HIGH CONFIDENCE",
  medium: "🟡 MEDIUM CONFIDENCE",
  low: "🟠 LOW CONFIDENCE",
  none: "⚪ NO CLEAR CAUSE",
};

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

export interface SlackAlertData {
  incidentId: string;
  serviceName: string;
  projectName: string;
  aiSummary: string;
  confidence: ConfidenceLevel;
  matchedRule: string | null;
}

/**
 * Sends an incident alert to a Slack channel via Incoming Webhook.
 *
 * Called by correlationWorker.ts after creating an incident, if the
 * project has a Slack webhook URL configured.
 *
 * Non-fatal: Slack failure never blocks incident creation.
 * The incident is already saved to DB before this is called.
 *
 * @param webhookUrl  - the Slack Incoming Webhook URL from slack_workspace_config
 * @param data        - incident details to display in the message
 */
export async function sendSlackAlert(
  webhookUrl: string,
  data: SlackAlertData,
): Promise<void> {
  const incidentUrl = `${process.env.FRONTEND_URL}/incidents/${data.incidentId}`;
  const color = CONFIDENCE_COLORS[data.confidence];
  const confidenceLabel = CONFIDENCE_LABELS[data.confidence];

  // Slack "attachments" format — still widely supported and simpler than blocks
  // The "color" field controls the coloured left stripe on the card
  const payload = {
    text: `🚨 *Incident detected in ${data.projectName}*`,
    attachments: [
      {
        color,
        title: data.serviceName,
        title_link: incidentUrl,
        text: data.aiSummary,
        fields: [
          {
            title: "Confidence",
            value: confidenceLabel,
            short: true,
          },
          {
            title: "Rule Matched",
            value: data.matchedRule
              ? data.matchedRule.replace(/_/g, " ") // "deploy_error_log" → "deploy error log"
              : "No matching rule",
            short: true,
          },
        ],
        actions: [
          {
            type: "button",
            text: "View Incident →",
            url: incidentUrl,
            style: "primary",
          },
        ],
        footer: "RADIX · Root cause, not just alerts",
        ts: Math.floor(Date.now() / 1000), // Unix timestamp for "X minutes ago"
      },
    ],
  };

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      // Slack returns plain text errors like "invalid_payload" or "no_service"
      const errorText = await response.text();
      throw new Error(`Slack returned ${response.status}: ${errorText}`);
    }

    console.log(
      `[slack] ✅ Alert sent to Slack for ${data.serviceName}`,
      `(confidence: ${data.confidence})`,
    );
  } catch (err: any) {
    // Non-fatal — log and continue
    // The incident is already saved to DB and shown on the dashboard
    console.error("[slack] Failed to send alert:", err.message);
  }
}

/**
 * Sends a test message to verify the webhook URL is working.
 * Called when the user saves their Slack config in Project Settings.
 * Lets them confirm the URL is correct before a real incident happens.
 *
 * @param webhookUrl  - the URL to test
 * @param projectName - shown in the test message
 * @returns true if the message was delivered, false if it failed
 */
export async function sendSlackTestMessage(
  webhookUrl: string,
  projectName: string,
): Promise<boolean> {
  const payload = {
    text: `✅ *RADIX connected successfully!*`,
    attachments: [
      {
        color: "#16a34a",
        text: `This channel will now receive incident alerts for *${projectName}*. When something breaks, you'll see a message here immediately.`,
        footer: "RADIX · Root-Cause Intelligence",
      },
    ],
  };

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `[slack] Test message failed: ${response.status} ${errorText}`,
      );
      return false;
    }

    console.log(`[slack] ✅ Test message delivered for project ${projectName}`);
    return true;
  } catch (err: any) {
    console.error("[slack] Test message error:", err.message);
    return false;
  }
}
