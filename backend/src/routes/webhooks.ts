import { Router, Request, Response } from 'express'
import { db } from '../db'
import { deployments } from '../db/schema'
import { eq } from 'drizzle-orm'

const router = Router()

router.post('/github', async (req: Request, res: Response) => {
  try {
    const event = req.headers['x-github-event'] as string
    const payload = req.body

    if (event !== 'push') {
      return res.json({ ignored: true })
    }

    console.log(`[webhooks] GitHub push received: ${payload.repository.full_name}`)

    const commitSha = payload.head_commit?.id
    const commitMessage = payload.head_commit?.message
    const pusher = payload.pusher?.name || 'unknown'
    const filesChanged: any = [
      ...(payload.head_commit?.added || []),
      ...(payload.head_commit?.modified || []),
    ]

    // TODO: Extract projectId from repo name
    const projectId = 'hardcoded_for_now'

    // Check if deployment already exists (DUPLICATE PREVENTION)
    const existing = await db.query.deployments.findFirst({
      where: (deployments, { eq }) => eq(deployments.commitSha, commitSha),
    })

    if (existing) {
      console.log(`[webhooks] Duplicate deployment detected: ${commitSha}`)
      return res.json({ received: true, duplicate: true, deploymentId: existing.id })
    }

    // Store deployment
    const [deployment] = await db
      .insert(deployments)
      .values({
        projectId: projectId as any,
        commitId: commitSha,
        commitSha,
        deployedBy: pusher,
        filesChanged,
        timestamp: new Date(payload.head_commit?.timestamp || Date.now()),
      })
      .returning()

    console.log(`[webhooks] Deployment stored: ${deployment.id}`)
    return res.json({ received: true, deploymentId: deployment.id })
  } catch (err: any) {
    console.error('[webhooks] GitHub error:', err.message)
    res.status(500).json({ error: 'Failed to process webhook' })
  }
})

router.get('/deployments', async (req: Request, res: Response) => {
  try {
    const allDeployments = await db.query.deployments.findMany({
      limit: 50,
      orderBy: (deployments) => [deployments.timestamp],
    })

    return res.json(allDeployments)
  } catch (err: any) {
    console.error('[webhooks] Get deployments error:', err.message)
    res.status(500).json({ error: 'Failed to fetch deployments' })
  }
})

export default router