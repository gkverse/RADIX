import { Router, Request, Response } from 'express'
import crypto from 'crypto'
import { z } from 'zod'
import { verifyJWT } from './auth'

const router = Router()

// Mock storage for projects and API keys
const mockProjects: Record<string, any> = {}
const mockApiKeys: Record<string, string> = {}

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

// POST /api/projects - Create project + generate API key
router.post('/', verifyJWT, (req: Request, res: Response) => {
  try {
    const { name, repoName } = projectSchema.parse(req.body)
    console.log(`[projects] POST / - creating project: ${name} (${repoName || 'no repo'})`)

    const projectId = `proj_${Date.now()}`
    const rawApiKey = generateApiKey(projectId)
    const apiKeyHash = hashApiKey(rawApiKey)

    // Store project
    mockProjects[projectId] = {
      id: projectId,
      name,
      repoName: repoName || null,
      ownerId: req.userId,
      apiKeyHash,
      createdAt: new Date(),
    }

    // Store API key mapping
    mockApiKeys[apiKeyHash] = projectId

    console.log(`[projects] Project created: ${projectId} by ${req.userId}`)

    return res.status(201).json({
      project: {
        id: projectId,
        name,
        repoName: repoName || null,
        createdAt: new Date(),
      },
      apiKey: rawApiKey,
      message: '⚠️ Save your API key now — you cannot retrieve it again',
    })
  } catch (err: any) {
    console.error('[projects] Create error:', err.message)
    res.status(400).json({ error: err.message || 'Project creation failed' })
  }
})

// GET /api/projects/:id - Get project details
router.get('/:id', verifyJWT, (req: Request, res: Response) => {
  console.log(`[projects] GET /:id - ${req.params.id}`)
  
  const project = mockProjects[req.params.id]
  if (!project) {
    console.warn(`[projects] Project not found: ${req.params.id}`)
    return res.status(404).json({ error: 'Project not found' })
  }

  const { apiKeyHash, ...safeProject } = project
  return res.json(safeProject)
})

// GET /api/projects - List user's projects
router.get('/', verifyJWT, (req: Request, res: Response) => {
  console.log(`[projects] GET / - listing projects for ${req.userId}`)
  
  const userProjects = Object.values(mockProjects).filter(
    (p: any) => p.ownerId === req.userId
  )
  
  console.log(`[projects] Found ${userProjects.length} projects`)
  return res.json(userProjects)
})

export default router