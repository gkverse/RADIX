import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './db/schema'

import authRoutes from './routes/auth'
import projectRoutes from './routes/projects'
import eventsRoutes from './routes/events'
import webhookRoutes from './routes/webhooks'
import { loginLimiter, registerLimiter, eventsLimiter } from './middleware/rateLimits'

const app = express()

// Database connection
const sql = postgres(process.env.DATABASE_URL!)
export const db = drizzle(sql, { schema })

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json({ limit: '10mb' }))

// Rate limiting
app.use('/api/auth/register', registerLimiter)
app.use('/api/auth/login', loginLimiter)
app.use('/api/events', eventsLimiter)

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/events', eventsRoutes)
app.use('/api/webhooks', webhookRoutes)

// Health endpoint
app.get('/health', async (req, res) => {
  try {
    await sql`SELECT 1`
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() })
  } catch {
    res.status(503).json({ status: 'error', database: 'disconnected' })
  }
})

// Error handling (MUST be last)
app.use((err: any, req: express.Request, res: express.Response) => {
  console.error('[error]', err)
  res.status(500).json({ error: 'Internal server error' })
})

// Start server
const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`)
  console.log(`📊 Health check: curl http://localhost:${PORT}/health`)
})

export default app