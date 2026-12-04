import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { db } from "../db/index";
import { metrics, logs, projects, projectMembers } from "../db/schema";
import { and, desc, eq } from "drizzle-orm";
import { hashApiKey } from "../lib/crypto";
import { getRedisValue, setRedisValue } from "../lib/redis";
import { addCorrelationJob } from "../lib/queue";
import { emitToProject } from "../lib/socket";
import { requireAuth } from "../middleware/auth";

const router = Router();

const metricSchema = z.object({
  serviceName: z.string().min(1).optional().default("default"),
  cpu: z.number().min(0).max(100),
  errorRate: z.number().min(0).max(100),
  responseTime: z.number().min(0),
  dbLatency: z.number().min(0),
  timestamp: z.string().optional(),
});

const logSchema = z.object({
  message: z.string().min(1),
  level: z.enum(["info", "warn", "error"]).default("info"),
  timestamp: z.string().optional(),
});

async function verifyMembership(
  res: Response,
  userId: string,
  projectId: string,
): Promise<boolean> {
  const rows = await db
    .select({ id: projectMembers.id })
    .from(projectMembers)
    .where(
      and(
        eq(projectMembers.userId, userId),
        eq(projectMembers.projectId, projectId),
      ),
    )
    .limit(1);
  if (rows.length > 0) return true;

  const owned = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.ownerId, userId)))
    .limit(1);
  if (owned.length > 0) return true;

  res.status(403).json({ error: "You are not a member of this project" });
  return false;
}

// Middleware: Validate X-API-Key against SHA-256 hash in PostgreSQL (with optional Redis cache)
export async function validateApiKey(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const apiKey = req.headers["x-api-key"] as string | undefined;
  if (!apiKey) {
    return res.status(401).json({ error: "Missing X-API-Key header" });
  }

  const parts = apiKey.split("_");
  if (parts.length < 3 || (parts[0] !== "eip" && parts[0] !== "radix")) {
    return res.status(401).json({ error: "Invalid API key format" });
  }

  try {
    const keyHash = hashApiKey(apiKey);
    const cacheKey = `apikey_hash:${keyHash}`;

    const cachedProjectId = await getRedisValue(cacheKey);
    if (cachedProjectId) {
      req.projectId = cachedProjectId;
      return next();
    }

    const rows = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.apiKeyHash, keyHash))
      .limit(1);

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid API key" });
    }

    const projectId = rows[0].id;
    await setRedisValue(cacheKey, 3600, projectId);

    req.projectId = projectId;
    next();
  } catch (err: any) {
    console.error("[events] API key validation error:", err.message);
    return res.status(500).json({ error: "Failed to validate API key" });
  }
}

// POST /api/events/metric
router.post("/metric", validateApiKey, async (req: Request, res: Response) => {
  try {
    const data = metricSchema.parse(req.body);
    console.log(
      `[events] POST /metric - ${data.serviceName}: cpu=${data.cpu}%, errorRate=${data.errorRate}%, responseTime=${data.responseTime}ms`,
    );

    const [metric] = await db
      .insert(metrics)
      .values({
        projectId: req.projectId!,
        serviceName: data.serviceName,
        cpu: data.cpu,
        errorRate: data.errorRate,
        responseTime: data.responseTime,
        dbLatency: data.dbLatency,
        recordedAt: data.timestamp ? new Date(data.timestamp) : new Date(),
      })
      .returning();

    try {
      emitToProject(req.projectId!, "metrics:update", metric);
    } catch {
      // Socket.io is optional in tests / standalone scripts
    }

    const queued = await addCorrelationJob({
      projectId: req.projectId!,
      serviceName: data.serviceName,
      metricId: metric.id,
    });

    return res.status(202).json({ queued, accepted: true, id: metric.id });
  } catch (err: any) {
    console.error("[events] Metric error:", err.message);
    res.status(400).json({ error: err.message || "Invalid metric data" });
  }
});

// POST /api/events/log
router.post("/log", validateApiKey, async (req: Request, res: Response) => {
  try {
    const data = logSchema.parse(req.body);
    console.log(`[events] POST /log - [${data.level}] ${data.message}`);

    const [log] = await db
      .insert(logs)
      .values({
        projectId: req.projectId!,
        message: data.message,
        level: data.level,
        createdAt: data.timestamp ? new Date(data.timestamp) : new Date(),
      })
      .returning();

    return res.status(202).json({ accepted: true, queued: false, id: log.id });
  } catch (err: any) {
    console.error("[events] Log error:", err.message);
    res.status(400).json({ error: err.message || "Invalid log data" });
  }
});

// GET /api/events/metrics (authenticated, scoped to a project the user belongs to)
router.get("/metrics", requireAuth, async (req: Request, res: Response) => {
  try {
    const projectId = (req.query.projectId as string | undefined)?.trim();
    if (!projectId) {
      return res
        .status(400)
        .json({ error: "projectId query parameter is required" });
    }
    if (!(await verifyMembership(res, req.userId!, projectId))) return;

    const projectMetrics = await db
      .select()
      .from(metrics)
      .where(eq(metrics.projectId, projectId))
      .orderBy(desc(metrics.recordedAt))
      .limit(100);

    return res.json({
      count: projectMetrics.length,
      recent: projectMetrics.slice(0, 60),
    });
  } catch (err: any) {
    console.error("[events] Get metrics error:", err.message);
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
});

// GET /api/events/logs (authenticated, scoped to a project the user belongs to)
router.get("/logs", requireAuth, async (req: Request, res: Response) => {
  try {
    const projectId = (req.query.projectId as string | undefined)?.trim();
    if (!projectId) {
      return res
        .status(400)
        .json({ error: "projectId query parameter is required" });
    }
    if (!(await verifyMembership(res, req.userId!, projectId))) return;

    const projectLogs = await db
      .select()
      .from(logs)
      .where(eq(logs.projectId, projectId))
      .orderBy(desc(logs.createdAt))
      .limit(100);

    return res.json({
      count: projectLogs.length,
      recent: projectLogs.slice(0, 10),
    });
  } catch (err: any) {
    console.error("[events] Get logs error:", err.message);
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

export default router;
