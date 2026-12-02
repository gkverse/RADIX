import { Router, Request, Response } from "express";
import { db } from "../db/index";
import { deployments, projects } from "../db/schema";
import { and, desc, eq, or } from "drizzle-orm";
import { verifyGitHubSignature } from "../lib/crypto";

const router = Router();

router.post("/github", async (req: Request, res: Response) => {
  try {
    const event = req.headers["x-github-event"] as string | undefined;
    const signature = req.headers["x-hub-signature-256"] as string | undefined;
    const rawBody: Buffer =
      (req as any).rawBody || Buffer.from(JSON.stringify(req.body));

    const secret = process.env.GITHUB_WEBHOOK_SECRET;
    if (secret && secret !== "dev-secret") {
      if (!signature || !verifyGitHubSignature(rawBody, signature, secret)) {
        console.warn("[webhooks] Invalid GitHub signature");
        return res.status(401).json({ error: "Invalid signature" });
      }
    }

    if (event !== "push") {
      return res.json({ ignored: true });
    }

    const repoFullName = req.body.repository?.full_name as string | undefined;
    const repoShortName = req.body.repository?.name as string | undefined;
    const queryProjectId = req.query.projectId as string | undefined;

    let projectId = queryProjectId;

    if (!projectId && (repoFullName || repoShortName)) {
      const conditions = [
        repoFullName ? eq(projects.repoName, repoFullName) : undefined,
        repoShortName ? eq(projects.repoName, repoShortName) : undefined,
      ].filter(Boolean) as any[];

      const matchedProjects = await db
        .select({ id: projects.id })
        .from(projects)
        .where(conditions.length > 1 ? or(...conditions) : conditions[0])
        .limit(1);

      projectId = matchedProjects[0]?.id;
    }

    if (!projectId) {
      console.warn(
        `[webhooks] No matching project found for repo: ${repoFullName || repoShortName || "unknown"}`,
      );
      return res.status(404).json({
        error: "No project configured with matching repoName",
      });
    }

    const commitSha = req.body.head_commit?.id || req.body.after;
    if (!commitSha) {
      return res.status(400).json({ error: "Missing head_commit.id in payload" });
    }

    const pusher = req.body.pusher?.name || "unknown";
    const filesChanged: string[] = [
      ...(req.body.head_commit?.added || []),
      ...(req.body.head_commit?.modified || []),
    ];

    const existing = await db
      .select({ id: deployments.id })
      .from(deployments)
      .where(
        and(
          eq(deployments.projectId, projectId),
          eq(deployments.commitSha, commitSha),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      console.log(`[webhooks] Duplicate deployment detected: ${commitSha}`);
      return res.json({
        received: true,
        duplicate: true,
        deploymentId: existing[0].id,
      });
    }

    const [deployment] = await db
      .insert(deployments)
      .values({
        projectId,
        commitId: commitSha.slice(0, 7),
        commitSha,
        deployedBy: pusher,
        filesChanged,
        timestamp: new Date(req.body.head_commit?.timestamp || Date.now()),
      })
      .returning();

    console.log(`[webhooks] Deployment stored: ${deployment.id}`);
    return res.json({ received: true, deploymentId: deployment.id });
  } catch (err: any) {
    console.error("[webhooks] GitHub error:", err.message);
    res.status(500).json({ error: "Failed to process webhook" });
  }
});

router.get("/deployments", async (req: Request, res: Response) => {
  try {
    const projectId = req.query.projectId as string | undefined;
    const rows = projectId
      ? await db
          .select()
          .from(deployments)
          .where(eq(deployments.projectId, projectId))
          .orderBy(desc(deployments.timestamp))
          .limit(50)
      : await db
          .select()
          .from(deployments)
          .orderBy(desc(deployments.timestamp))
          .limit(50);

    return res.json(rows);
  } catch (err: any) {
    console.error("[webhooks] Get deployments error:", err.message);
    res.status(500).json({ error: "Failed to fetch deployments" });
  }
});

export default router;
