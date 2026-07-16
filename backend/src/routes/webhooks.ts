import { Router, Request, Response } from 'express'

const router = Router()

// Mock storage
const mockDeployments: any[] = []

// POST /api/webhooks/github
router.post('/github', (req: Request, res: Response) => {
  // Return 200 immediately (GitHub expects fast response)
  res.status(200).json({ received: true })

  // Process webhook (async, after response)
  const event = req.headers['x-github-event'] as string
  if (event !== 'push') {
    console.log(`[webhook] Ignoring non-push event: ${event}`)
    return
  }

  const payload = req.body
  const repoName = payload.repository?.full_name
  const commit = payload.head_commit

  if (!commit || !repoName) {
    console.warn('[webhook] Missing commit or repo name')
    return
  }

  // Store deployment
  const deployment = {
    id: `deploy_${Date.now()}`,
    projectId: `proj_mock_${repoName}`,
    commitId: commit.id,
    commitSha: commit.id,
    deployedBy: payload.pusher?.name || 'unknown',
    filesChanged: [
      ...(commit.added || []),
      ...(commit.modified || []),
      ...(commit.removed || []),
    ],
    timestamp: new Date(commit.timestamp),
  }

  mockDeployments.push(deployment)

  console.log(`[webhook] Deployment received:`)
  console.log(`  Repo: ${repoName}`)
  console.log(`  Commit: ${commit.id.substring(0, 7)}`)
  console.log(`  By: ${payload.pusher?.name || 'unknown'}`)
  console.log(`  Files changed: ${deployment.filesChanged.length}`)
})

// GET /api/webhooks/deployments (for debugging)
router.get('/deployments', (req: Request, res: Response) => {
  return res.json({ count: mockDeployments.length, recent: mockDeployments.slice(-10) })
})

export default router