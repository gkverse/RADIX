import { Router, Request, Response } from 'express'
import { db } from '../db'
import { deployments } from '../db/schema'
import { eq } from 'drizzle-orm'
import crypto from 'crypto'

const router = Router()

// Verify GitHub webhook signature
function verifyGitHubSignature(payload: string, signature: string): boolean {
  const secret = process.env.GITHUB_WEBHOOK_SECRET || 'dev-secret'
  const hash = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex')
  
  const expectedSignature = `sha256=${hash}`
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  )
}

router.post('/github', async (req: Request, res: Response) => {
  try {
    const event = req.headers['x-github-event'] as string
    const signature = req.headers['x-hub-signature-256'] as string
    const payload = JSON.stringify(req.body)

    // Verify signature (skip in dev if no secret)
    if (process.env.GITHUB_WEBHOOK_SECRET && process.env.GITHUB_WEBHOOK_SECRET !== 'dev-secret') {
      if (!signature || !verifyGitHubSignature(payload, signature)) {
        console.warn('[webhooks] Invalid GitHub signature')
        return res.status(401).json({ error: 'Invalid signature' })
      }
      console.log('[webhooks] GitHub signature verified ✅')
    }

    if (event !== 'push') {
      return res.json({ ignored: true })
    }

    console.log(`[webhooks] GitHub push received: ${req.body.repository.full_name}`)

    const commitSha = req.body.head_commit?.id
    const pusher = req.body.pusher?.name || 'unknown'
    const filesChanged: any = [
      ...(req.body.head_commit?.added || []),
      ...(req.body.head_commit?.modified || []),
    ]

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
        timestamp: new Date(req.body.head_commit?.timestamp || Date.now()),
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