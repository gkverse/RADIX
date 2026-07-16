import { Router, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { z } from 'zod'

const router = Router()

// In-memory mock storage (for development only)
const mockUsers: Record<string, any> = {}

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
})

// Middleware to verify JWT
export function verifyJWT(req: Request, res: Response, next: any) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'No token provided' })

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }
    req.userId = payload.userId
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}

// POST /api/auth/register
router.post('/register', (req: Request, res: Response) => {
  try {
    const { name, email, password } = registerSchema.parse(req.body)

    if (mockUsers[email]) {
      return res.status(409).json({ error: 'Email already registered' })
    }

    const userId = `user_${Date.now()}`
    mockUsers[email] = { id: userId, name, email, password }

    const token = jwt.sign({ userId }, process.env.JWT_SECRET!, { expiresIn: '7d' })

    return res.status(201).json({
      token,
      user: { id: userId, name, email },
    })
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Registration failed' })
  }
})

// POST /api/auth/login
router.post('/login', (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body)

    const user = mockUsers[email]
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' })

    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    })
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Login failed' })
  }
})

// GET /api/auth/me
router.get('/me', verifyJWT, (req: Request, res: Response) => {
  // In real app, would look up user from DB
  // For now, just return the userId
  return res.json({ id: req.userId, email: 'user@example.com' })
})

export default router