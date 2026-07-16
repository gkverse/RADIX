import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

/**
 * Middleware to verify JWT token
 * Required for protected routes
 *
 * Expected header: Authorization: Bearer <token>
 * Extracts userId from JWT and attaches to req.userId
 *
 * CRITICAL: Always use Bearer scheme, never store tokens in cookies for API
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header' })
    }

    // Remove "Bearer " prefix (7 characters)
    const token = authHeader.slice(7)

    // Verify JWT signature and expiry
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }

    // Attach userId to request for use in route handlers
    req.userId = payload.userId
    next()
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' })
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' })
    }
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

/**
 * Optional: Extract token without requiring it
 * Useful for endpoints that work with or without auth
 */
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7)
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }
      req.userId = payload.userId
    }
  } catch {
    // Silently ignore — auth is optional
  }
  next()
}