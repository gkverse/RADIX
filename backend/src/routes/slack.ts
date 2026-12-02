import { Router, Request, Response } from "express";
import { z } from "zod";
import { db } from "../db/index";
import { projects, projectMembers, slackWorkspaceConfig } from "../db/schema";
import { and, eq } from "drizzle-orm";
import { verifyJWT } from "./auth";
import { sendSlackTestMessage } from "../lib/slack";

const router = Router();

const slackConfigSchema = z.object({
  projectId: z.string().uuid(),
  webhookUrl: z.string().url(),
});

async function isProjectMember(
  userId: string,
  projectId: string,
): Promise<boolean> {
  const member = await db
    .select({ id: projectMembers.id })
    .from(projectMembers)
    .where(
      and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.userId, userId),
      ),
    )
    .limit(1);
  if (member.length > 0) return true;

  const owner = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.ownerId, userId)))
    .limit(1);
  return owner.length > 0;
}

// POST /api/slack/config - Create or update Slack webhook for a project
router.post("/config", verifyJWT, async (req: Request, res: Response) => {
  try {
    const { projectId, webhookUrl } = slackConfigSchema.parse(req.body);
    const userId = req.userId!;

    if (!(await isProjectMember(userId, projectId))) {
      return res
        .status(403)
        .json({ error: "You are not a member of this project" });
    }

    const [config] = await db
      .insert(slackWorkspaceConfig)
      .values({
        projectId,
        slackWebhookUrl: webhookUrl,
        createdBy: userId,
      })
      .onConflictDoUpdate({
        target: slackWorkspaceConfig.projectId,
        set: {
          slackWebhookUrl: webhookUrl,
          createdBy: userId,
        },
      })
      .returning();

    const proj = await db
      .select({ name: projects.name })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    const testDelivered = await sendSlackTestMessage(
      webhookUrl,
      proj[0]?.name || "RADIX Project",
    );

    return res.status(201).json({
      config: {
        id: config.id,
        projectId: config.projectId,
        createdAt: config.createdAt,
        configured: true,
      },
      testDelivered,
      message: "Slack workspace configured",
    });
  } catch (err: any) {
    console.error("[slack] Config error:", err.message);
    res.status(400).json({ error: err.message || "Failed to configure Slack" });
  }
});

// GET /api/slack/config?projectId=...
router.get("/config", verifyJWT, async (req: Request, res: Response) => {
  try {
    const projectId = req.query.projectId as string | undefined;
    if (!projectId) {
      return res.status(400).json({ error: "projectId query param required" });
    }

    if (!(await isProjectMember(req.userId!, projectId))) {
      return res
        .status(403)
        .json({ error: "You are not a member of this project" });
    }

    const rows = await db
      .select({
        id: slackWorkspaceConfig.id,
        projectId: slackWorkspaceConfig.projectId,
        createdAt: slackWorkspaceConfig.createdAt,
      })
      .from(slackWorkspaceConfig)
      .where(eq(slackWorkspaceConfig.projectId, projectId))
      .limit(1);

    if (rows.length === 0) {
      return res.status(404).json({ error: "No Slack config found" });
    }

    return res.json({ ...rows[0], configured: true });
  } catch (err: any) {
    console.error("[slack] Get config error:", err.message);
    res.status(500).json({ error: "Failed to fetch Slack config" });
  }
});

// DELETE /api/slack/config?projectId=...
router.delete("/config", verifyJWT, async (req: Request, res: Response) => {
  try {
    const projectId = req.query.projectId as string | undefined;
    if (!projectId) {
      return res.status(400).json({ error: "projectId query param required" });
    }

    if (!(await isProjectMember(req.userId!, projectId))) {
      return res
        .status(403)
        .json({ error: "You are not a member of this project" });
    }

    await db
      .delete(slackWorkspaceConfig)
      .where(eq(slackWorkspaceConfig.projectId, projectId));

    return res.json({ message: "Slack config removed" });
  } catch (err: any) {
    console.error("[slack] Delete config error:", err.message);
    res.status(500).json({ error: "Failed to delete Slack config" });
  }
});

export default router;
