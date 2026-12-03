import cron from "node-cron";
import { db } from "../db/index";
import {
  metrics,
  incidents,
  projects,
  projectMembers,
  users,
  slackWorkspaceConfig,
} from "../db/schema";
import { desc, eq, gte, and, or } from "drizzle-orm";
import { checkAnomaly } from "./baselineEngine";
import { runRuleEngine } from "./ruleEngine";
import { generateAiSummary } from "./aiSummary";
import { generatePostmortem } from "./postmortem";
import { emitToProject } from "../lib/socket";
import { sendIncidentAlert } from "../lib/email";
import { sendSlackAlert } from "../lib/slack";
import type { MetricEvent, IncidentSocketPayload } from "../types/index";

const POLL_CRON = "*/10 * * * * *";
const QUICK_ERROR_THRESHOLD = 8;
const QUICK_CPU_THRESHOLD = 80;
const QUICK_DB_THRESHOLD = 250;
const COOLDOWN_MS = 10 * 60 * 1000;
const FRESHNESS_MS = 60 * 1000;

const RULE_LABELS: Record<string, string> = {
  deploy_error_log: "Deployment caused errors and log anomalies",
  deploy_db_log: "Deployment caused database latency spike",
  deploy_error: "Deployment caused error rate spike",
  deploy_cpu: "Deployment caused CPU spike",
  external_dependency: "External dependency failure detected",
  traffic_surge: "Unexpected traffic surge",
  multiple_deploys: "Multiple deployments — cause unclear",
};

async function findSuspiciousServices(): Promise<
  { projectId: string; serviceName: string }[]
> {
  const since = new Date(Date.now() - FRESHNESS_MS);
  return db
    .selectDistinct({
      projectId: metrics.projectId,
      serviceName: metrics.serviceName,
    })
    .from(metrics)
    .where(
      and(
        gte(metrics.recordedAt, since),
        or(
          gte(metrics.errorRate, QUICK_ERROR_THRESHOLD),
          gte(metrics.cpu, QUICK_CPU_THRESHOLD),
          gte(metrics.dbLatency, QUICK_DB_THRESHOLD),
        ),
      ),
    );
}

async function getLatestMetric(
  projectId: string,
  serviceName: string,
): Promise<MetricEvent | null> {
  const rows = await db
    .select({
      serviceName: metrics.serviceName,
      cpu: metrics.cpu,
      errorRate: metrics.errorRate,
      responseTime: metrics.responseTime,
      dbLatency: metrics.dbLatency,
    })
    .from(metrics)
    .where(
      and(
        eq(metrics.projectId, projectId),
        eq(metrics.serviceName, serviceName),
      ),
    )
    .orderBy(desc(metrics.recordedAt))
    .limit(1);
  return rows[0] ?? null;
}

async function hasRecentIncident(
  projectId: string,
  serviceName: string,
): Promise<boolean> {
  const since = new Date(Date.now() - COOLDOWN_MS);
  const rows = await db
    .select({ id: incidents.id })
    .from(incidents)
    .where(
      and(
        eq(incidents.projectId, projectId),
        eq(incidents.serviceName, serviceName),
        gte(incidents.createdAt, since),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

async function createIncident(params: {
  projectId: string;
  serviceName: string;
  title: string;
  confidence: string;
  evidence: object;
  aiSummary: string;
}): Promise<string> {
  const rows = await db
    .insert(incidents)
    .values({
      projectId: params.projectId,
      serviceName: params.serviceName,
      title: params.title,
      status: "open",
      confidence: params.confidence as any,
      evidence: params.evidence as any,
      aiSummary: params.aiSummary,
    })
    .returning({ id: incidents.id });
  return rows[0].id;
}

async function getProjectName(projectId: string): Promise<string> {
  const rows = await db
    .select({ name: projects.name })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  return rows[0]?.name ?? "Unknown Project";
}

async function getMemberEmails(projectId: string): Promise<string[]> {
  const rows = await db
    .select({ email: users.email })
    .from(projectMembers)
    .innerJoin(users, eq(projectMembers.userId, users.id))
    .where(eq(projectMembers.projectId, projectId));
  return rows.map((r) => r.email);
}

async function getSlackWebhookUrl(projectId: string): Promise<string | null> {
  const rows = await db
    .select({ slackWebhookUrl: slackWorkspaceConfig.slackWebhookUrl })
    .from(slackWorkspaceConfig)
    .where(eq(slackWorkspaceConfig.projectId, projectId))
    .limit(1);
  return rows[0]?.slackWebhookUrl ?? null;
}

// Services currently being analysed. The BullMQ jobs (concurrency 5) and the
// 10-second poll can both call analyseService for the same service while the
// first call is still waiting on the LLM. Without this guard, every one of
// them passes the cooldown check (the incident row isn't written yet) and you
// get duplicate incidents, emails and LLM calls.
const inFlight = new Set<string>();

export async function analyseService(
  projectId: string,
  serviceName: string,
): Promise<void> {
  const key = `${projectId}:${serviceName}`;
  if (inFlight.has(key)) return;
  inFlight.add(key);
  try {
    await analyseServiceUnlocked(projectId, serviceName);
  } finally {
    inFlight.delete(key);
  }
}

async function analyseServiceUnlocked(
  projectId: string,
  serviceName: string,
): Promise<void> {
  const latestMetric = await getLatestMetric(projectId, serviceName);
  if (!latestMetric) return;

  const { isAnomalous, baselines } = await checkAnomaly(
    projectId,
    latestMetric,
  );
  if (!isAnomalous) return;

  const result = await runRuleEngine(
    projectId,
    latestMetric,
    baselines.errorRate,
    baselines.dbLatency,
  );
  if (!result.triggered) {
    console.log(
      `[worker] Anomaly in ${serviceName} — no rule matched, skipping`,
    );
    return;
  }

  if (await hasRecentIncident(projectId, serviceName)) {
    console.log(
      `[worker] Skipping ${serviceName} — incident exists within cooldown`,
    );
    return;
  }

  const aiSummary = await generateAiSummary(result);
  const ruleLabel =
    RULE_LABELS[result.matchedRule ?? ""] ?? "Service anomaly detected";
  const incidentId = await createIncident({
    projectId,
    serviceName,
    title: `${serviceName} — ${ruleLabel}`,
    confidence: result.confidence,
    evidence: result.evidence as object,
    aiSummary,
  });

  console.log(
    `[worker] ✅ Incident: ${incidentId.slice(0, 8)}... | ${serviceName} | ${result.matchedRule} | ${result.confidence.toUpperCase()}`,
  );

  const payload: IncidentSocketPayload = {
    incidentId,
    projectId,
    serviceName,
    aiSummary,
    confidence: result.confidence,
    status: "open",
    createdAt: new Date().toISOString(),
  };
  try {
    emitToProject(projectId, "incident:new", payload);
  } catch {
    console.log(`[worker] Socket.io not ready — incident saved to DB only`);
  }

  const [projectName, memberEmails, slackUrl] = await Promise.all([
    getProjectName(projectId),
    getMemberEmails(projectId),
    getSlackWebhookUrl(projectId),
  ]);

  await sendIncidentAlert(memberEmails, {
    incidentId,
    serviceName,
    projectName,
    aiSummary,
    confidence: result.confidence,
  });

  if (slackUrl) {
    await sendSlackAlert(slackUrl, {
      incidentId,
      serviceName,
      projectName,
      aiSummary,
      confidence: result.confidence,
      matchedRule: result.matchedRule,
    });
  }
}

let isRunning = false;

export async function pollTick(): Promise<void> {
  if (isRunning) return;
  isRunning = true;
  try {
    const suspicious = await findSuspiciousServices();
    if (suspicious.length === 0) return;
    console.log(
      `[worker] 🔍 Analysing ${suspicious.length} suspicious service(s)`,
    );
    for (const { projectId, serviceName } of suspicious) {
      try {
        await analyseService(projectId, serviceName);
      } catch (err: any) {
        console.error(`[worker] Error in ${serviceName}:`, err.message);
      }
    }
  } catch (err: any) {
    console.error("[worker] Poll tick error:", err.message);
  } finally {
    isRunning = false;
  }
}

let scheduledTask: ReturnType<typeof cron.schedule> | null = null;

export function startCorrelationWorker(): void {
  if (scheduledTask) {
    console.warn("[worker] Already running");
    return;
  }
  scheduledTask = cron.schedule(POLL_CRON, pollTick);
  console.log("[worker] ✅ Started — polling every 10 seconds");
}

export function stopCorrelationWorker(): void {
  scheduledTask?.stop();
  scheduledTask = null;
  console.log("[worker] Stopped");
}
