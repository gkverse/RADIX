import { Request, Response, NextFunction } from 'express'

/**
 * Global error handling middleware
 * Catches all unhandled errors and returns proper 5XX responses
 *
 * Must be the LAST middleware registered in Express app
 */
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('[error]', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  })

  // Don't expose internal details to client
  const statusCode = err.statusCode || 500
  const message = statusCode === 500 ? 'Internal server error' : err.message

  return res.status(statusCode).json({
    error: message,
    timestamp: new Date().toISOString(),
  })
}