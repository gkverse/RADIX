import { Resend } from "resend";
import type { ConfidenceLevel } from "../types/index";

// =============================================================================
// EMAIL SERVICE
//
// WHAT IT DOES IN PLAIN TERMS:
//   Sends two types of emails:
//   1. Incident alerts — notifies the whole team when something breaks
//   2. Team invites    — sent when someone adds a new teammate to the project
//
// ROLE IN THE SYSTEM:
//   Called by correlationWorker.ts  → sendIncidentAlert()
//   Called by routes/team.ts        → sendTeamInvite()
//
// SETUP (add to your .env):
//   RESEND_API_KEY=re_your_key_here
//   RESEND_FROM_EMAIL=onboarding@resend.dev   ← free plan default
//
// NOTE ON FREE PLAN:
//   Resend's free tier only allows sending FROM onboarding@resend.dev until
//   you verify a custom domain. For dev and demo, that address works fine.
// =============================================================================

const resend = new Resend(process.env.RESEND_API_KEY || "");
const FROM = `RADIX Alerts <${process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev"}>`;

const CONFIDENCE_COLORS: Record<ConfidenceLevel, string> = {
  high: "#16a34a",
  medium: "#d97706",
  low: "#ea580c",
  none: "#6b7280",
};

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  high: "HIGH CONFIDENCE",
  medium: "MEDIUM CONFIDENCE",
  low: "LOW CONFIDENCE",
  none: "NO CLEAR CAUSE",
};

function wrapEmail(content: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f9fafb;">
  <div style="max-width:600px;margin:40px auto;padding:0 20px;">
    <div style="background:#111827;border-radius:8px 8px 0 0;padding:20px 32px;">
      <p style="margin:0;color:#9ca3af;font-size:12px;letter-spacing:.1em;text-transform:uppercase;">
        Engineering Intelligence Platform
      </p>
    </div>
    <div style="background:#fff;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;padding:32px;">
      ${content}
    </div>
    <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:20px;">
      You received this because you are a member of this project.
    </p>
  </div>
</body>
</html>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Incident Alert
// ─────────────────────────────────────────────────────────────────────────────

export interface IncidentAlertData {
  incidentId: string;
  serviceName: string;
  aiSummary: string;
  confidence: ConfidenceLevel;
  projectName: string;
}

/**
 * Sends an incident alert to all project members.
 *
 * Called by correlationWorker.ts right after creating an incident.
 * The caller fetches member emails from DB and passes them in here.
 * This function only handles the sending — not the DB lookup.
 *
 * Non-fatal: email failure never blocks incident creation.
 */
export async function sendIncidentAlert(
  toEmails: string[],
  data: IncidentAlertData,
): Promise<void> {
  if (toEmails.length === 0) {
    console.log("[email] No recipients for incident alert — skipping");
    return;
  }

  const color = CONFIDENCE_COLORS[data.confidence];
  const label = CONFIDENCE_LABELS[data.confidence];
  const incidentUrl = `${process.env.FRONTEND_URL}/incidents/${data.incidentId}`;

  const content = `
    <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:12px 16px;margin-bottom:24px;">
      <span style="font-size:18px;">🚨</span>
      <span style="color:#dc2626;font-weight:600;font-size:14px;margin-left:8px;">Incident Detected</span>
    </div>

    <h1 style="margin:0 0 4px;font-size:22px;color:#111827;">${data.serviceName}</h1>
    <p style="margin:0 0 20px;color:#6b7280;font-size:14px;">Project: ${data.projectName}</p>

    <span style="
      display:inline-block;background:${color};color:#fff;
      font-size:11px;font-weight:700;letter-spacing:.05em;
      padding:4px 10px;border-radius:4px;margin-bottom:20px;
    ">${label}</span>

    <div style="background:#eff6ff;border-left:4px solid #3b82f6;border-radius:0 6px 6px 0;padding:16px 20px;margin-bottom:28px;">
      <p style="margin:0 0 6px;font-size:11px;font-weight:600;color:#1d4ed8;text-transform:uppercase;">AI Summary</p>
      <p style="margin:0;color:#1e40af;font-size:14px;line-height:1.6;">${data.aiSummary}</p>
    </div>

    <a href="${incidentUrl}" style="
      display:inline-block;background:#111827;color:#fff;
      text-decoration:none;font-size:14px;font-weight:600;
      padding:12px 24px;border-radius:6px;
    ">View Incident →</a>
  `;

  try {
    await resend.emails.send({
      from: FROM,
      to: toEmails,
      subject: `🚨 ${data.serviceName} incident — ${data.projectName}`,
      html: wrapEmail(content),
    });
    console.log(
      `[email] ✅ Incident alert sent to ${toEmails.length} recipient(s)`,
    );
  } catch (err: any) {
    console.error("[email] Failed to send incident alert:", err.message);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Team Invite
// ─────────────────────────────────────────────────────────────────────────────

export interface TeamInviteData {
  inviterName: string;
  projectName: string;
}

/**
 * Sends a team invitation email to a new teammate.
 *
 * Called by routes/team.ts when a project owner adds a new member.
 * Non-fatal: email failure never blocks the member being added to the DB.
 */
export async function sendTeamInvite(
  toEmail: string,
  data: TeamInviteData,
): Promise<void> {
  const registerUrl = `${process.env.FRONTEND_URL}/register`;

  const content = `
    <h1 style="margin:0 0 8px;font-size:22px;color:#111827;">You've been invited</h1>
    <p style="margin:0 0 20px;color:#374151;font-size:15px;line-height:1.6;">
      <strong>${data.inviterName}</strong> has invited you to join
      <strong>${data.projectName}</strong> on Engineering Intelligence Platform.
    </p>
    <p style="color:#6b7280;font-size:14px;line-height:1.6;margin-bottom:28px;">
      RADIX monitors your services and automatically surfaces root causes when
      something breaks — so your team spends less time investigating and more time fixing.
    </p>
    <a href="${registerUrl}" style="
      display:inline-block;background:#111827;color:#fff;
      text-decoration:none;font-size:14px;font-weight:600;
      padding:12px 24px;border-radius:6px;
    ">Accept Invite →</a>
    <p style="margin-top:24px;color:#9ca3af;font-size:12px;">
      If you weren't expecting this, you can safely ignore this email.
    </p>
  `;

  try {
    await resend.emails.send({
      from: FROM,
      to: [toEmail],
      subject: `${data.inviterName} invited you to ${data.projectName}`,
      html: wrapEmail(content),
    });
    console.log(`[email] ✅ Invite sent to ${toEmail}`);
  } catch (err: any) {
    console.error("[email] Failed to send team invite:", err.message);
  }
}
