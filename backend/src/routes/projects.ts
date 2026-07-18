import { Router, Request, Response } from 'express'
import crypto from 'crypto'
import { z } from 'zod'
import { db } from '../db'
import { projects } from '../db/schema'
import { verifyJWT } from './auth'
import { eq } from 'drizzle-orm'

const router = Router()

const projectSchema = z.object({
  name: z.string().min(2),
  repoName: z.string().optional(),
})

// Helper: Generate API key
function generateApiKey(projectId: string): string {
  const random = crypto.randomBytes(32).toString('hex')
  return `eip_${projectId}_${random}`
}

// Helper: Hash API key
function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex')
}

// POST /api/projects - Create project + generate API key (REAL DATABASE)
router.post('/', verifyJWT, async (req: Request, res: Response) => {
  try {
    const { name, repoName } = projectSchema.parse(req.body)
    console.log(`[projects] POST / - creating project: ${name} (${repoName || 'no repo'})`)

    // Generate API key first to get its hash
    const tempProjectId = 'temp' // Temporary, will be replaced with real ID
    const tempRawApiKey = generateApiKey(tempProjectId)
    const apiKeyHash = hashApiKey(tempRawApiKey)

    // Write to REAL database
    const [project] = await db
      .insert(projects)
      .values({
        name,
        repoName: repoName || null,
        ownerId: req.userId as any,
        apiKeyHash,
      })
      .returning()

    // Generate REAL API key with actual project ID
    const rawApiKey = generateApiKey(project.id)

    // Update the API key hash with the correct one
    await db
      .update(projects)
      .set({
        apiKeyHash: hashApiKey(rawApiKey),
      })
      .where(eq(projects.id, project.id))

    console.log(`[projects] Project created: ${project.id} by ${req.userId}`)

    return res.status(201).json({
      project: {
        id: project.id,
        name: project.name,
        repoName: project.repoName,
        createdAt: project.createdAt,
      },
      apiKey: rawApiKey,
      message: '⚠️ Save your API key now — you cannot retrieve it again',
    })
  } catch (err: any) {
    console.error('[projects] Create error:', err.message)
    res.status(400).json({ error: err.message || 'Project creation failed' })
  }
})

// GET /api/projects/:id - Get project details (REAL DATABASE)
router.get('/:id', verifyJWT, async (req: Request, res: Response) => {
  try {
    console.log(`[projects] GET /:id - ${req.params.id}`)

    const project = await db.query.projects.findFirst({
      where: (projects, { eq }) => eq(projects.id, req.params.id),
    })

    if (!project) {
      console.warn(`[projects] Project not found: ${req.params.id}`)
      return res.status(404).json({ error: 'Project not found' })
    }

    const { apiKeyHash, ...safeProject } = project
    return res.json(safeProject)
  } catch (err: any) {
    console.error('[projects] Get error:', err.message)
    res.status(400).json({ error: 'Failed to fetch project' })
  }
})

// GET /api/projects - List user's projects (REAL DATABASE)
router.get('/', verifyJWT, async (req: Request, res: Response) => {
  try {
    console.log(`[projects] GET / - listing projects for ${req.userId}`)

    const userProjects = await db.query.projects.findMany({
      where: (projects, { eq }) => eq(projects.ownerId, req.userId as any),
    })

    console.log(`[projects] Found ${userProjects.length} projects`)
    return res.json(userProjects)
  } catch (err: any) {
    console.error('[projects] List error:', err.message)
    res.status(400).json({ error: 'Failed to fetch projects' })
  }
})

export default router