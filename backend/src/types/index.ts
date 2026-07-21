// =============================================================================
// SHARED TYPES — Engineering Intelligence Platform
//
// MERGED VERSION — combines Person 1's types with Person 2's intelligence layer
//
// Person 1's code uses: User, Project, Metric, LogEntry, Deployment,
//                       Incident, IncidentComment, ProjectMember, ApiKeyAudit
//
// Person 2's code uses: MetricRow, LogRow, DeploymentRow, IncidentRow,
//                       CommentRow + intelligence layer types
//
// Both naming conventions work — type aliases at the bottom of each section
// map one to the other so neither side needs to change their imports.
// =============================================================================

// ─────────────────────────────────────────────────────────────────────────────
// PERSON 1'S TYPES (primary — do not rename these)
// ─────────────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
}

export interface Project {
  id: string;
  name: string;
  apiKeyHash: string;
  repoName: string | null;
  ownerId: string;
  createdAt: Date;
}

export interface ApiKeyAudit {
  id: string;
  projectId: string;
  action: "generated" | "regenerated" | "revoked";
  regeneratedBy: string;
  createdAt: Date;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: "owner" | "member";
  invitedAt: Date;
}

export interface Metric {
  id: string;
  projectId: string;
  serviceName: string;
  cpu: number;
  errorRate: number;
  responseTime: number;
  dbLatency: number;
  recordedAt: Date;
}

export interface LogEntry {
  id: string;
  projectId: string;
  message: string;
  level: "info" | "warn" | "error";
  createdAt: Date;
}

export interface Deployment {
  id: string;
  projectId: string;
  commitId: string;
  commitSha: string;
  deployedBy: string;
  filesChanged: string[];
  timestamp: Date;
}

export interface Incident {
  id: string;
  projectId: string;
  serviceName: string;
  title: string;
  status: "open" | "investigating" | "resolved";
  aiSummary: string | null;
  confidence: "high" | "medium" | "low" | "none";
  evidence: Record<string, unknown> | null;
  postmortem: string | null;
  postmortemGeneratedAt: Date | null;
  summaryAccurate: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
}

export interface IncidentComment {
  id: string;
  incidentId: string;
  userId: string;
  message: string;
  createdAt: Date;
}

export interface SlackConfig {
  id: string;
  projectId: string;
  slackWebhookUrl: string;
  createdBy: string;
  createdAt: Date;
}

// ─── Aliases so Person 2's worker files work without changes ─────────────────
// Person 2's imports like: import type { MetricRow } from '../types/index'
// resolve to Person 1's interfaces above
export type UserRow = User;
export type ProjectRow = Project;
export type ProjectMemberRow = ProjectMember;
export type MetricRow = Metric;
export type LogRow = LogEntry;
export type DeploymentRow = Deployment;
export type IncidentRow = Incident;
export type CommentRow = IncidentComment;
export type SlackConfigRow = SlackConfig;

// ─────────────────────────────────────────────────────────────────────────────
// INCOMING EVENT SHAPES
//
// Payloads that arrive at Person 1's ingestion endpoints from the demo app.
// Validated with Zod in the routes, then stored in the DB.
// Person 2's workers read these from the DB as Metric / LogEntry / Deployment.
// ─────────────────────────────────────────────────────────────────────────────

export interface MetricEvent {
  serviceName: string;
  cpu: number;
  errorRate: number;
  responseTime: number;
  dbLatency: number;
  timestamp?: string; // ISO 8601 — defaults to now() if omitted
}

export interface LogEvent {
  message: string;
  level: "info" | "warn" | "error";
  timestamp?: string;
}

export interface DeployEvent {
  commitId: string;
  commitSha: string;
  deployedBy: string;
  filesChanged: string[];
  timestamp: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// INTELLIGENCE LAYER TYPES (Person 2 only)
//
// These types represent the output of the correlation engine.
// Not used by Person 1's routes or middleware — only by Person 2's workers.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Rolling statistics for one metric over the last 30 readings.
 *
 * In plain terms: "what is the normal range for this number?"
 * The baseline engine computes this so the rule engine can say
 * "this is 3× above normal" rather than just "this is above 20%".
 *
 * Output of: baselineEngine.ts
 * Input to:  ruleEngine.ts
 */
export interface Baseline {
  mean: number; // average of last N readings
  stddev: number; // how much readings normally vary
  sampleSize: number; // how many readings were available
}

/**
 * A specific metric that was found to be anomalous.
 * Stored in the Evidence object so the frontend can show
 * "DB latency: 45ms (normal) → 670ms (current)"
 */
export interface MetricAnomaly {
  metric: string; // "errorRate" | "dbLatency" | "cpu" | "responseTime"
  baseline: number; // what the rolling mean was
  current: number; // what the value is right now
  stddev: number; // standard deviation at time of detection
}

/**
 * The specific signals the rule engine found when it investigated.
 * Stored as JSON in the incidents.evidence column in Supabase.
 * Displayed as the "Evidence List" on the incident detail page.
 *
 * Example:
 *   recentDeploy: { deployedBy: "himanshu", filesChanged: ["PaymentService.ts"] }
 *   metricAnomaly: { metric: "dbLatency", baseline: 45, current: 670 }
 *   matchedLog: "SQL Timeout: connection pool exhausted"
 */
export interface Evidence {
  recentDeploy: Deployment | null; // deployment found in last 10 min (or null)
  metricAnomaly: MetricAnomaly | null; // which metric spiked
  matchedLog: string | null; // the exact log line that matched
}

/**
 * Confidence level — derived from how many signals matched.
 * Shown as a badge on the incident card and detail page.
 *
 * 3 signals matched → "high"
 * 2 signals matched → "medium"
 * 1 signal matched  → "low"
 * 0 signals matched → "none" (no incident created)
 */
export type ConfidenceLevel = "high" | "medium" | "low" | "none";

/**
 * The complete output of runRuleEngine().
 *
 * This object travels through the entire intelligence pipeline:
 *   ruleEngine → aiSummary → correlationWorker (saves to DB + emits Socket.io)
 *
 * triggered = false → do not create an incident
 * triggered = true  → create an incident with this evidence + confidence
 */
export interface CorrelationResult {
  triggered: boolean; // should we create an incident?
  matchedRule: string | null; // which rule fired e.g. "deploy_error_log"
  confidence: ConfidenceLevel; // derived from confidenceScore
  confidenceScore: number; // raw count of matched signals (0–3)
  evidence: Evidence; // what signals were found
}

/**
 * Shape of the Socket.io payload emitted to the frontend
 * when a new incident is created.
 *
 * The frontend dashboard listens for 'incident:new' events
 * and prepends this to the incident feed without page refresh.
 */
export interface IncidentSocketPayload {
  incidentId: string;
  projectId: string;
  serviceName: string;
  aiSummary: string;
  confidence: ConfidenceLevel;
  status: "open" | "investigating" | "resolved";
  createdAt: string; // ISO 8601
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPRESS REQUEST AUGMENTATION
//
// Tells TypeScript that req.userId and req.projectId exist on every request.
// These are attached by Person 1's auth middleware and validateApiKey middleware.
// Without this block, any file using req.userId gets a TypeScript error.
// DO NOT REMOVE.
// ─────────────────────────────────────────────────────────────────────────────

declare global {
  namespace Express {
    interface Request {
      userId?: string; // set by auth middleware after JWT verification
      projectId?: string; // set by validateApiKey middleware
    }
  }
}
