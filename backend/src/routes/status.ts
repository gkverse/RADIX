import { Router, Request, Response } from "express";
import { db } from "../db/index";
import { projects, metrics, incidents } from "../db/schema";
import { desc, eq } from "drizzle-orm";

const router = Router();

// GET /api/status/:projectId - Public status page endpoint
router.get("/:projectId", async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const projectRows =
      projectId === "default"
        ? await db.select().from(projects).limit(1)
        : await db
            .select()
            .from(projects)
            .where(eq(projects.id, projectId))
            .limit(1);

    if (projectRows.length === 0) {
      return res.status(404).json({ error: "Project not found" });
    }

    const project = projectRows[0];

    const [recentMetrics, recentIncidents] = await Promise.all([
      db
        .select()
        .from(metrics)
        .where(eq(metrics.projectId, project.id))
        .orderBy(desc(metrics.recordedAt))
        .limit(50),
      db
        .select({
          id: incidents.id,
          serviceName: incidents.serviceName,
          title: incidents.title,
          status: incidents.status,
          aiSummary: incidents.aiSummary,
          confidence: incidents.confidence,
          createdAt: incidents.createdAt,
          resolvedAt: incidents.resolvedAt,
        })
        .from(incidents)
        .where(eq(incidents.projectId, project.id))
        .orderBy(desc(incidents.createdAt))
        .limit(10),
    ]);

    const serviceMap = new Map<
      string,
      { name: string; status: "healthy" | "degraded" | "down"; uptimePercent: number }
    >();

    for (const m of recentMetrics) {
      if (serviceMap.has(m.serviceName)) continue;
      const status =
        m.errorRate > 20 ? "down" : m.errorRate > 5 ? "degraded" : "healthy";
      const uptimePercent = Math.max(0, Math.min(100, 100 - m.errorRate));
      serviceMap.set(m.serviceName, {
        name: m.serviceName,
        status,
        uptimePercent,
      });
    }

    const services = Array.from(serviceMap.values());
    const hasDown = services.some((s) => s.status === "down");
    const hasDegraded = services.some((s) => s.status === "degraded");
    const overallStatus = hasDown
      ? "major_outage"
      : hasDegraded
        ? "partial_outage"
        : "operational";

    return res.json({
      projectName: project.name,
      overallStatus,
      services,
      recentIncidents,
    });
  } catch (err: any) {
    console.error("[status] Error:", err.message);
    res.status(500).json({ error: "Failed to fetch status" });
  }
});

export default router;
