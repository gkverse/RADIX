import { Router, Request, Response } from "express";
import { db } from "../db/index";
import {
  incidents,
  incidentComments,
  users,
  projectMembers,
} from "../db/schema";
import { eq, desc, and, ne, asc } from "drizzle-orm";
import { z } from "zod";
import { generatePostmortem } from "../workers/postmortem";
import { emitToProject } from "../lib/socket";
import { requireAuth } from "../middleware/auth";

const router = Router();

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
  if (rows.length === 0) {
    res.status(403).json({ error: "You are not a member of this project" });
    return false;
  }
  return true;
}

// GET /api/projects/:projectId/incidents
router.get(
  "/projects/:projectId/incidents",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      if (!(await verifyMembership(res, req.userId!, projectId))) return;
      const rows = await db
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
        .where(eq(incidents.projectId, projectId))
        .orderBy(desc(incidents.createdAt))
        .limit(50);
      res.json({ incidents: rows, count: rows.length });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch incidents" });
    }
  },
);

// GET /api/incidents/:id
router.get(
  "/incidents/:id",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(incidents)
        .where(eq(incidents.id, req.params.id))
        .limit(1);
      if (rows.length === 0)
        return res.status(404).json({ error: "Incident not found" });
      if (!(await verifyMembership(res, req.userId!, rows[0].projectId)))
        return;
      res.json({ incident: rows[0] });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch incident" });
    }
  },
);

// GET /api/incidents/:id/similar
router.get(
  "/incidents/:id/similar",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const current = await db
        .select({
          projectId: incidents.projectId,
          serviceName: incidents.serviceName,
        })
        .from(incidents)
        .where(eq(incidents.id, req.params.id))
        .limit(1);
      if (current.length === 0)
        return res.status(404).json({ error: "Incident not found" });
      const { projectId, serviceName } = current[0];
      if (!(await verifyMembership(res, req.userId!, projectId))) return;
      const similar = await db
        .select({
          id: incidents.id,
          serviceName: incidents.serviceName,
          title: incidents.title,
          aiSummary: incidents.aiSummary,
          confidence: incidents.confidence,
          createdAt: incidents.createdAt,
          resolvedAt: incidents.resolvedAt,
        })
        .from(incidents)
        .where(
          and(
            eq(incidents.projectId, projectId),
            eq(incidents.serviceName, serviceName),
            eq(incidents.status, "resolved"),
            ne(incidents.id, req.params.id),
          ),
        )
        .orderBy(desc(incidents.resolvedAt))
        .limit(5);
      const withDuration = similar.map((inc) => ({
        ...inc,
        durationMinutes:
          inc.createdAt && inc.resolvedAt
            ? Math.round(
                (new Date(inc.resolvedAt).getTime() -
                  new Date(inc.createdAt).getTime()) /
                  60000,
              )
            : null,
        aiSummary: inc.aiSummary
          ? inc.aiSummary.substring(0, 120) +
            (inc.aiSummary.length > 120 ? "..." : "")
          : null,
      }));
      res.json({ similar: withDuration, count: withDuration.length });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch similar incidents" });
    }
  },
);

// PATCH /api/incidents/:id/status
const statusSchema = z.object({
  status: z.enum(["open", "investigating", "resolved"]),
});

router.patch(
  "/incidents/:id/status",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const parsed = statusSchema.safeParse(req.body);
      if (!parsed.success)
        return res
          .status(400)
          .json({ error: "status must be open, investigating, or resolved" });
      const existing = await db
        .select({ projectId: incidents.projectId })
        .from(incidents)
        .where(eq(incidents.id, req.params.id))
        .limit(1);
      if (existing.length === 0)
        return res.status(404).json({ error: "Incident not found" });
      if (!(await verifyMembership(res, req.userId!, existing[0].projectId)))
        return;
      const { status } = parsed.data;
      const updateValues: Record<string, any> = { status };
      if (status === "resolved") updateValues.resolvedAt = new Date();
      else updateValues.resolvedAt = null;
      const updated = await db
        .update(incidents)
        .set(updateValues)
        .where(eq(incidents.id, req.params.id))
        .returning({
          id: incidents.id,
          status: incidents.status,
          resolvedAt: incidents.resolvedAt,
        });
      res.json({ incident: updated[0] });
      try {
        emitToProject(existing[0].projectId, "incident:updated", {
          incidentId: req.params.id,
          projectId: existing[0].projectId,
          status,
          resolvedAt: updateValues.resolvedAt?.toISOString() ?? null,
        });
      } catch {}
      if (status === "resolved") {
        generatePostmortem(req.params.id).catch((err) =>
          console.error("[incidents] Postmortem failed:", err.message),
        );
      }
    } catch (err: any) {
      res.status(500).json({ error: "Failed to update status" });
    }
  },
);

// POST /api/incidents/:id/feedback
const feedbackSchema = z.object({ accurate: z.boolean() });

router.post(
  "/incidents/:id/feedback",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const parsed = feedbackSchema.safeParse(req.body);
      if (!parsed.success)
        return res.status(400).json({ error: "accurate must be a boolean" });
      const existing = await db
        .select({ projectId: incidents.projectId })
        .from(incidents)
        .where(eq(incidents.id, req.params.id))
        .limit(1);
      if (existing.length === 0)
        return res.status(404).json({ error: "Incident not found" });
      if (!(await verifyMembership(res, req.userId!, existing[0].projectId)))
        return;
      const value = parsed.data.accurate ? "up" : "down";
      await db
        .update(incidents)
        .set({ summaryAccurate: value })
        .where(eq(incidents.id, req.params.id));
      res.json({ feedback: value, message: "Feedback recorded" });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to record feedback" });
    }
  },
);

// GET /api/incidents/:id/comments
router.get(
  "/incidents/:id/comments",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const incident = await db
        .select({ projectId: incidents.projectId })
        .from(incidents)
        .where(eq(incidents.id, req.params.id))
        .limit(1);
      if (incident.length === 0)
        return res.status(404).json({ error: "Incident not found" });
      if (!(await verifyMembership(res, req.userId!, incident[0].projectId)))
        return;
      const comments = await db
        .select({
          id: incidentComments.id,
          message: incidentComments.message,
          createdAt: incidentComments.createdAt,
          userId: incidentComments.userId,
          userName: users.name,
        })
        .from(incidentComments)
        .innerJoin(users, eq(incidentComments.userId, users.id))
        .where(eq(incidentComments.incidentId, req.params.id))
        .orderBy(asc(incidentComments.createdAt));
      res.json({ comments, count: comments.length });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  },
);

// POST /api/incidents/:id/comments
const commentSchema = z.object({ message: z.string().min(1).max(1000) });

router.post(
  "/incidents/:id/comments",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const parsed = commentSchema.safeParse(req.body);
      if (!parsed.success)
        return res
          .status(400)
          .json({ error: "Message is required (max 1000 chars)" });
      const incident = await db
        .select({ projectId: incidents.projectId })
        .from(incidents)
        .where(eq(incidents.id, req.params.id))
        .limit(1);
      if (incident.length === 0)
        return res.status(404).json({ error: "Incident not found" });
      const { projectId } = incident[0];
      if (!(await verifyMembership(res, req.userId!, projectId))) return;
      const newComment = await db
        .insert(incidentComments)
        .values({
          incidentId: req.params.id,
          userId: req.userId!,
          message: parsed.data.message,
        })
        .returning({
          id: incidentComments.id,
          message: incidentComments.message,
          createdAt: incidentComments.createdAt,
          userId: incidentComments.userId,
        });
      const commenter = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, req.userId!))
        .limit(1);
      const commentWithName = {
        ...newComment[0],
        userName: commenter[0]?.name ?? "Unknown",
      };
      res.status(201).json({ comment: commentWithName });
      try {
        emitToProject(projectId, "comment:new", {
          incidentId: req.params.id,
          comment: commentWithName,
        });
      } catch {}
    } catch (err: any) {
      res.status(500).json({ error: "Failed to add comment" });
    }
  },
);

export default router;
