import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { slackWorkspaceConfig } from '../db/schema'
import { eq } from 'drizzle-orm'
import { verifyJWT } from './auth'

const router = Router()

const slackConfigSchema = z.object({
  projectId: z.string(),
  workspaceId: z.string().min(1),
  channelId: z.string().min(1),
  webhookUrl: z.string().url(),
})

// POST /api/slack/config - Add Slack workspace
router.post('/config', verifyJWT, async (req: Request, res: Response) => {
  try {
    const { projectId, workspaceId, channelId, webhookUrl } = slackConfigSchema.parse(req.body)

    console.log(`[slack] POST /config - workspace: ${workspaceId}, channel: ${channelId}`)

    const values: any = {
      projectId,
      workspaceId,
      channelId,
      webhookUrl,
    }

    const [config] = await db
      .insert(slackWorkspaceConfig)
      .values(values)
      .returning()

    return res.status(201).json({ config, message: 'Slack workspace configured' })
  } catch (err: any) {
    console.error('[slack] Config error:', err.message)
    res.status(400).json({ error: err.message || 'Failed to configure Slack' })
  }
})

// GET /api/slack/config - Get Slack config for project
router.get('/config', async (req: Request, res: Response) => {
  try {
    const projectId = req.query.projectId as string

    if (!projectId) {
      return res.status(400).json({ error: 'projectId query param required' })
    }

    console.log(`[slack] GET /config - project: ${projectId}`)

    const config = await db.query.slackWorkspaceConfig.findFirst({
      where: (config, { eq }) => eq(config.projectId, projectId as any),
    })

    if (!config) {
      return res.status(404).json({ error: 'No Slack config found' })
    }

    return res.json(config)
  } catch (err: any) {
    console.error('[slack] Get config error:', err.message)
    res.status(500).json({ error: 'Failed to fetch Slack config' })
  }
})

// DELETE /api/slack/config - Remove Slack config
router.delete('/config', verifyJWT, async (req: Request, res: Response) => {
  try {
    const projectId = req.query.projectId as string

    if (!projectId) {
      return res.status(400).json({ error: 'projectId query param required' })
    }

    console.log(`[slack] DELETE /config - project: ${projectId}`)

    await db
      .delete(slackWorkspaceConfig)
      .where(eq(slackWorkspaceConfig.projectId, projectId as any))

    return res.json({ message: 'Slack config removed' })
  } catch (err: any) {
    console.error('[slack] Delete config error:', err.message)
    res.status(500).json({ error: 'Failed to delete Slack config' })
  }
})

export default router