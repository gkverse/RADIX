import { Router, Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { db } from '../db'
import { users } from '../db/schema'
import { eq } from 'drizzle-orm'

const router = Router()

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

// POST /api/auth/register - WRITE TO REAL DATABASE
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password } = registerSchema.parse(req.body)
    console.log(`[auth] POST /register - ${email}`)

    // Check if user exists in REAL database
    const existing = await db.query.users.findFirst({
      where: eq(users.email, email),
    })

    if (existing) {
      console.warn(`[auth] User already exists: ${email}`)
      return res.status(409).json({ error: 'Email already registered' })
    }

    // Create user in REAL database
    const [newUser] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash: password, // TODO: actually hash this with bcryptjs
      })
      .returning()

    const token = jwt.sign({ userId: newUser.id }, process.env.JWT_SECRET!, {
      expiresIn: '7d',
    })

    console.log(`[auth] User registered: ${email} (${newUser.id})`)

    return res.status(201).json({
      token,
      user: { id: newUser.id, name: newUser.name, email: newUser.email },
    })
  } catch (err: any) {
    console.error('[auth] Register error:', err.message)
    res.status(400).json({ error: err.message || 'Registration failed' })
  }
})

// POST /api/auth/login - READ FROM REAL DATABASE
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body)
    console.log(`[auth] POST /login - ${email}`)

    // Find user in REAL database
    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
    })

    if (!user || user.passwordHash !== password) {
      console.warn(`[auth] Login failed: ${email} - invalid credentials`)
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
      expiresIn: '7d',
    })

    console.log(`[auth] User logged in: ${email}`)

    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    })
  } catch (err: any) {
    console.error('[auth] Login error:', err.message)
    res.status(400).json({ error: err.message || 'Login failed' })
  }
})

// GET /api/auth/me - READ FROM REAL DATABASE
router.get('/me', verifyJWT, async (req: Request, res: Response) => {
  try {
    console.log(`[auth] GET /me - ${req.userId}`)

    const user = await db.query.users.findFirst({
      where: eq(users.id, req.userId as any),
    })

    if (!user) {
      console.warn(`[auth] User not found: ${req.userId}`)
      return res.status(404).json({ error: 'User not found' })
    }

    return res.json({ id: user.id, name: user.name, email: user.email })
  } catch (err: any) {
    console.error('[auth] Me error:', err.message)
    res.status(400).json({ error: 'Failed to get user' })
  }
})

export default router