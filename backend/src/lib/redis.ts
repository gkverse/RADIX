import Redis from 'ioredis'

/**
 * Redis client for caching and rate limiting
 * Connected to Upstash Redis via REDIS_URL env var
 */
export const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000)
    return delay
  },
  enableReadyCheck: false,
  enableOfflineQueue: false,
})

redis.on('connect', () => {
  console.log('✅ Redis connected')
})

redis.on('error', (err) => {
  console.error('❌ Redis error:', err)
})

/**
 * Test Redis connection
 * Call this during startup
 */
export async function testRedisConnection(): Promise<boolean> {
  try {
    const pong = await redis.ping()
    console.log('✅ Redis pinged:', pong)
    return pong === 'PONG'
  } catch (err) {
    console.error('❌ Redis ping failed:', err)
    return false
  }
}