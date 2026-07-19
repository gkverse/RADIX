import { Router, Request, Response } from 'express'
import { db } from '../db'
import { incidents, incidentComments } from '../db/schema'
import { eq, desc } from 'drizzle-orm'
import { verifyJWT } from './auth'

const router = Router()

// GET /api/incidents - List all incidents
router.get('/', async (req: Request, res: Response) => {
  try {
    const allIncidents = await db.query.incidents.findMany({
      limit: 50,
      orderBy: (incidents) => [desc(incidents.createdAt)],
    })

    console.log(`[incidents] GET / - returning ${allIncidents.length} incidents`)
    return res.json(allIncidents)
  } catch (err: any) {
    console.error('[incidents] List error:', err.message)
    res.status(500).json({ error: 'Failed to fetch incidents' })
  }
})

// GET /api/incidents/:id - Get incident details
router.get('/:id', async (req: Request, res: Response) => {
  try {
    console.log(`[incidents] GET /:id - ${req.params.id}`)

    const incident = await db.query.incidents.findFirst({
      where: (incidents, { eq }) => eq(incidents.id, req.params.id),
    })

    if (!incident) {
      console.warn(`[incidents] Incident not found: ${req.params.id}`)
      return res.status(404).json({ error: 'Incident not found' })
    }

    // Get comments
    const comments = await db.query.incidentComments.findMany({
      where: (comments, { eq }) => eq(comments.incidentId, req.params.id),
      orderBy: (comments) => [desc(comments.createdAt)],
    })

    return res.json({ ...incident, comments })
  } catch (err: any) {
    console.error('[incidents] Get error:', err.message)
    res.status(500).json({ error: 'Failed to fetch incident' })
  }
})

// PATCH /api/incidents/:id - Update incident status
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { status, summaryAccurate } = req.body

    console.log(`[incidents] PATCH /:id - ${req.params.id}, status: ${status}`)

    const updateData: any = {}
    if (status) updateData.status = status
    if (summaryAccurate) updateData.summaryAccurate = summaryAccurate

    const [updated] = await db
      .update(incidents)
      .set(updateData)
      .where(eq(incidents.id, req.params.id))
      .returning()

    if (!updated) {
      return res.status(404).json({ error: 'Incident not found' })
    }

    return res.json(updated)
  } catch (err: any) {
    console.error('[incidents] Update error:', err.message)
    res.status(500).json({ error: 'Failed to update incident' })
  }
})

// POST /api/incidents/:id/comments - Add comment
router.post('/:id/comments', verifyJWT, async (req: Request, res: Response) => {
  try {
    const { message } = req.body

    console.log(`[incidents] POST /:id/comments - ${req.params.id}`)

    const [comment] = await db
      .insert(incidentComments)
      .values({
        incidentId: req.params.id as any,
        userId: req.userId as any,
        message,
      })
      .returning()

    return res.status(201).json(comment)
  } catch (err: any) {
    console.error('[incidents] Comment error:', err.message)
    res.status(500).json({ error: 'Failed to add comment' })
  }
})

export default router