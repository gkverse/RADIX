import { Router, Request, Response, NextFunction } from 'express'
import crypto from 'crypto'
import { z } from 'zod'

const router = Router()

// Mock storage
const mockMetrics: any[] = []
const mockLogs: any[] = []

// Validation schemas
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

// Middleware: Validate API key
function validateApiKey(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers['x-api-key'] as string
  if (!apiKey) {
    return res.status(401).json({ error: 'Missing X-API-Key header' })
  }

  req.projectId = `proj_mock_${apiKey.substring(0, 20)}`
  next()
}

// POST /api/events/metric
router.post('/metric', validateApiKey, (req: Request, res: Response) => {
  try {
    const data = metricSchema.parse(req.body)
    console.log(`[events] POST /metric - ${data.serviceName}: cpu=${data.cpu}%, errorRate=${data.errorRate}%, responseTime=${data.responseTime}ms`)

    const metric = {
      id: `metric_${Date.now()}`,
      projectId: req.projectId,
      serviceName: data.serviceName,
      cpu: data.cpu,
      errorRate: data.errorRate,
      responseTime: data.responseTime,
      dbLatency: data.dbLatency,
      recordedAt: data.timestamp ? new Date(data.timestamp) : new Date(),
    }

    mockMetrics.push(metric)

    return res.status(202).json({ queued: true, id: metric.id })
  } catch (err: any) {
    console.error('[events] Metric error:', err.message)
    res.status(400).json({ error: err.message || 'Invalid metric data' })
  }
})

// POST /api/events/log
router.post('/log', validateApiKey, (req: Request, res: Response) => {
  try {
    const data = logSchema.parse(req.body)
    console.log(`[events] POST /log - [${data.level}] ${data.message}`)

    const log = {
      id: `log_${Date.now()}`,
      projectId: req.projectId,
      message: data.message,
      level: data.level,
      createdAt: data.timestamp ? new Date(data.timestamp) : new Date(),
    }

    mockLogs.push(log)

    return res.status(202).json({ queued: true, id: log.id })
  } catch (err: any) {
    console.error('[events] Log error:', err.message)
    res.status(400).json({ error: err.message || 'Invalid log data' })
  }
})

// GET /api/events/metrics (for debugging)
router.get('/metrics', (req: Request, res: Response) => {
  console.log(`[events] GET /metrics - returning ${mockMetrics.length} metrics`)
  return res.json({ count: mockMetrics.length, recent: mockMetrics.slice(-10) })
})

// GET /api/events/logs (for debugging)
router.get('/logs', (req: Request, res: Response) => {
  console.log(`[events] GET /logs - returning ${mockLogs.length} logs`)
  return res.json({ count: mockLogs.length, recent: mockLogs.slice(-10) })
})

export default router