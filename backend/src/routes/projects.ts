import { Router, Request, Response } from "express";
import { z } from "zod";
import { db } from "../db/index";
import { projects, projectMembers, apiKeyAudit } from "../db/schema";
import { verifyJWT } from "./auth";
import { generateApiKey, hashApiKey } from "../lib/crypto";
import { eq, and, or } from "drizzle-orm";

const router = Router();

const createProjectSchema = z.object({
  name: z.string().min(2),
  repoName: z.string().optional(),
});

const updateProjectSchema = z.object({
  name: z.string().min(2).optional(),
  repoName: z.string().optional(),
});

// POST /api/projects - Create project + generate API key + add owner membership
router.post("/", verifyJWT, async (req: Request, res: Response) => {
  try {
    const { name, repoName } = createProjectSchema.parse(req.body);
    const userId = req.userId!;
    console.log(
      `[projects] POST / - creating project: ${name} (${repoName || "no repo"})`,
    );

    const placeholderHash = hashApiKey(generateApiKey("temp"));

    const [project] = await db
      .insert(projects)
      .values({
        name: name.trim(),
        repoName: repoName?.trim() || null,
        ownerId: userId,
        apiKeyHash: placeholderHash,
      })
      .returning();

    const rawApiKey = generateApiKey(project.id);

    await db
      .update(projects)
      .set({ apiKeyHash: hashApiKey(rawApiKey) })
      .where(eq(projects.id, project.id));

    await db.insert(projectMembers).values({
      projectId: project.id,
      userId,
      role: "owner",
    });

    await db.insert(apiKeyAudit).values({
      projectId: project.id,
      action: "generated",
      regeneratedBy: userId,
    });

    console.log(`[projects] Project created: ${project.id} by ${userId}`);

    return res.status(201).json({
      project: {
        id: project.id,
        name: project.name,
        repoName: project.repoName,
        ownerId: project.ownerId,
        createdAt: project.createdAt,
      },
      apiKey: rawApiKey,
      message: "Save your API key now — you cannot retrieve it again",
    });
  } catch (err: any) {
    console.error("[projects] Create error:", err.message);
    res.status(400).json({ error: err.message || "Project creation failed" });
  }
});

// GET /api/projects - List projects user owns or is a member of
router.get("/", verifyJWT, async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const rows = await db
      .select({
        id: projects.id,
        name: projects.name,
        repoName: projects.repoName,
        ownerId: projects.ownerId,
        createdAt: projects.createdAt,
      })
      .from(projects)
      .leftJoin(projectMembers, eq(projectMembers.projectId, projects.id))
      .where(
        or(eq(projects.ownerId, userId), eq(projectMembers.userId, userId)),
      );

    // Deduplicate in case user is both ownerId and in projectMembers
    const unique = Array.from(new Map(rows.map((p) => [p.id, p])).values());
    return res.json(unique);
  } catch (err: any) {
    console.error("[projects] List error:", err.message);
    res.status(400).json({ error: "Failed to fetch projects" });
  }
});

// GET /api/projects/:id - Get project details (members only)
router.get("/:id", verifyJWT, async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const projectRows = await db
      .select({
        id: projects.id,
        name: projects.name,
        repoName: projects.repoName,
        ownerId: projects.ownerId,
        createdAt: projects.createdAt,
      })
      .from(projects)
      .where(eq(projects.id, req.params.id))
      .limit(1);

    if (projectRows.length === 0) {
      return res.status(404).json({ error: "Project not found" });
    }

    const project = projectRows[0];
    if (project.ownerId !== userId) {
      const member = await db
        .select({ id: projectMembers.id })
        .from(projectMembers)
        .where(
          and(
            eq(projectMembers.projectId, project.id),
            eq(projectMembers.userId, userId),
          ),
        )
        .limit(1);
      if (member.length === 0) {
        return res
          .status(403)
          .json({ error: "You are not a member of this project" });
      }
    }

    return res.json(project);
  } catch (err: any) {
    console.error("[projects] Get error:", err.message);
    res.status(400).json({ error: "Failed to fetch project" });
  }
});

// PATCH /api/projects/:id - Update project name or repoName (owner only)
router.patch("/:id", verifyJWT, async (req: Request, res: Response) => {
  try {
    const parsed = updateProjectSchema.parse(req.body);
    const userId = req.userId!;

    const existing = await db
      .select({ id: projects.id, ownerId: projects.ownerId })
      .from(projects)
      .where(eq(projects.id, req.params.id))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (existing[0].ownerId !== userId) {
      return res
        .status(403)
        .json({ error: "Only the project owner can update settings" });
    }

    const updates: Partial<{ name: string; repoName: string | null }> = {};
    if (parsed.name !== undefined) updates.name = parsed.name.trim();
    if (parsed.repoName !== undefined) {
      updates.repoName = parsed.repoName.trim() || null;
    }

    const [updated] = await db
      .update(projects)
      .set(updates)
      .where(eq(projects.id, req.params.id))
      .returning({
        id: projects.id,
        name: projects.name,
        repoName: projects.repoName,
        ownerId: projects.ownerId,
        createdAt: projects.createdAt,
      });

    return res.json({ project: updated });
  } catch (err: any) {
    console.error("[projects] Update error:", err.message);
    res.status(400).json({ error: err.message || "Failed to update project" });
  }
});

// POST /api/projects/:id/regenerate-key - Rotate ingestion API key (owner only)
router.post(
  "/:id/regenerate-key",
  verifyJWT,
  async (req: Request, res: Response) => {
    try {
      const userId = req.userId!;
      const projectId = req.params.id;

      const existing = await db
        .select({ id: projects.id, ownerId: projects.ownerId })
        .from(projects)
        .where(eq(projects.id, projectId))
        .limit(1);

      if (existing.length === 0) {
        return res.status(404).json({ error: "Project not found" });
      }

      if (existing[0].ownerId !== userId) {
        return res
          .status(403)
          .json({ error: "Only the project owner can regenerate the API key" });
      }

      const rawApiKey = generateApiKey(projectId);
      await db
        .update(projects)
        .set({ apiKeyHash: hashApiKey(rawApiKey) })
        .where(eq(projects.id, projectId));

      await db.insert(apiKeyAudit).values({
        projectId,
        action: "regenerated",
        regeneratedBy: userId,
      });

      return res.json({
        apiKey: rawApiKey,
        message: "Old API key is now invalid. Update your apps immediately.",
      });
    } catch (err: any) {
      console.error("[projects] Regenerate key error:", err.message);
      res.status(500).json({ error: "Failed to regenerate API key" });
    }
  },
);

export default router;
