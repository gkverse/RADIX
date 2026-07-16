import rateLimit from 'express-rate-limit'

/**
 * Rate limiter for login endpoint
 * 10 attempts per 15 minutes per IP
 */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
  standardHeaders: false,
  legacyHeaders: false,
})

/**
 * Rate limiter for register endpoint
 * 5 attempts per hour per IP
 */
export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'Too many registration attempts. Try again in 1 hour.' },
  standardHeaders: false,
  legacyHeaders: false,
})

/**
 * Rate limiter for event ingestion endpoints
 * 100 requests per minute per API key
 */
export const eventsLimiter = rateLimit({
  keyGenerator: (req) => {
    return (req.headers['x-api-key'] as string) || req.ip || 'unknown'
  },
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Rate limit exceeded. Max 100 events per minute.' },
  standardHeaders: false,
  legacyHeaders: false,
})