import { Request, Response, NextFunction } from 'express'

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('[error]', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  })

  // Validation errors
  if (err.name === 'ZodError') {
    return res.status(400).json({ error: 'Validation failed', details: err.errors })
  }

  // Database errors
  if (err.message?.includes('UNIQUE violation')) {
    return res.status(409).json({ error: 'Resource already exists' })
  }

  if (err.message?.includes('foreign key')) {
    return res.status(400).json({ error: 'Invalid reference' })
  }

  // Authentication errors
  if (err.message === 'Invalid token') {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  // Default error
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
  })
}