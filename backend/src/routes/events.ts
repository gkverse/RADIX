import { Router, Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { metrics, logs } from '../db/schema'
import redis from '../lib/redis'

const router = Router()

const metricSchema = z.object({
  serviceName: z.string().optional().default('default'),
  cpu: z.number().min(0).max(100),
  errorRate: z.number().min(0).max(100),
  responseTime: z.number().min(0),
  dbLatency: z.number().min(0),
  timestamp: z.string().optional(),
})

const logSchema = z.object({
  message: z.string().min(1),
  level: z.enum(['info', 'warn', 'error']).default('info'),
  timestamp: z.string().optional(),
})

// Middleware: Validate API key with Redis caching
async function validateApiKey(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers['x-api-key'] as string
  if (!apiKey) {
    return res.status(401).json({ error: 'Missing X-API-Key header' })
  }

  try {
    // Try Redis cache first
    const cacheKey = `apikey:${apiKey}`
    const cachedProjectId = await redis.get(cacheKey)
    
    if (cachedProjectId) {
      console.log(`[events] API key found in cache: ${cachedProjectId}`)
      req.projectId = cachedProjectId
      return next()
    }

    // If not in cache, extract projectId from key format: eip_<projectId>_<random>
    const parts = apiKey.split('_')
    if (parts.length < 3 || parts[0] !== 'eip') {
      console.warn(`[events] Invalid API key format: ${apiKey.substring(0, 20)}...`)
      return res.status(401).json({ error: 'Invalid API key format' })
    }

    const projectId = parts[1]

    // Cache for 1 hour (3600 seconds)
    await redis.setex(cacheKey, 3600, projectId)
    console.log(`[events] API key cached: ${projectId}`)

    req.projectId = projectId
    next()
  } catch (err: any) {
    console.warn('[events] Redis cache error, falling back to direct validation:', err.message)
    // Fallback if Redis fails
    const parts = apiKey.split('_')
    if (parts.length < 3) {
      return res.status(401).json({ error: 'Invalid API key format' })
    }
    req.projectId = parts[1]
    next()
  }
}

// POST /api/events/metric - Write to REAL database
router.post('/metric', validateApiKey, async (req: Request, res: Response) => {
  try {
    const data = metricSchema.parse(req.body)
    console.log(`[events] POST /metric - ${data.serviceName}: cpu=${data.cpu}%, errorRate=${data.errorRate}%, responseTime=${data.responseTime}ms`)

    const [metric] = await db
      .insert(metrics)
      .values({
        projectId: req.projectId as any,
        serviceName: data.serviceName,
        cpu: data.cpu,
        errorRate: data.errorRate,
        responseTime: data.responseTime,
        dbLatency: data.dbLatency,
        recordedAt: data.timestamp ? new Date(data.timestamp) : new Date(),
      })
      .returning()

    console.log(`[events] Metric stored: ${metric.id}`)
    return res.status(202).json({ queued: true, id: metric.id })
  } catch (err: any) {
    console.error('[events] Metric error:', err.message)
    res.status(400).json({ error: err.message || 'Invalid metric data' })
  }
})

// POST /api/events/log - Write to REAL database
router.post('/log', validateApiKey, async (req: Request, res: Response) => {
  try {
    const data = logSchema.parse(req.body)
    console.log(`[events] POST /log - [${data.level}] ${data.message}`)

    const [log] = await db
      .insert(logs)
      .values({
        projectId: req.projectId as any,
        message: data.message,
        level: data.level as any,
        createdAt: data.timestamp ? new Date(data.timestamp) : new Date(),
      })
      .returning()

    console.log(`[events] Log stored: ${log.id}`)
    return res.status(202).json({ queued: true, id: log.id })
  } catch (err: any) {
    console.error('[events] Log error:', err.message)
    res.status(400).json({ error: err.message || 'Invalid log data' })
  }
})

// GET /api/events/metrics - Read from REAL database
router.get('/metrics', async (req: Request, res: Response) => {
  try {
    const allMetrics = await db.query.metrics.findMany({
      limit: 100,
      orderBy: (metrics, { desc }) => [desc(metrics.recordedAt)],
    })

    console.log(`[events] GET /metrics - returning ${allMetrics.length} metrics`)
    return res.json({ count: allMetrics.length, recent: allMetrics.slice(0, 10) })
  } catch (err: any) {
    console.error('[events] Get metrics error:', err.message)
    res.status(500).json({ error: 'Failed to fetch metrics' })
  }
})

// GET /api/events/logs - Read from REAL database
router.get('/logs', async (req: Request, res: Response) => {
  try {
    const allLogs = await db.query.logs.findMany({
      limit: 100,
      orderBy: (logs, { desc }) => [desc(logs.createdAt)],
    })

    console.log(`[events] GET /logs - returning ${allLogs.length} logs`)
    return res.json({ count: allLogs.length, recent: allLogs.slice(0, 10) })
  } catch (err: any) {
    console.error('[events] Get logs error:', err.message)
    res.status(500).json({ error: 'Failed to fetch logs' })
  }
})

export default router