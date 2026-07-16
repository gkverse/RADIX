import Redis from 'ioredis'

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379')

redis.on('error', (err) => {
  console.error('[redis] Connection error:', err)
})

redis.on('connect', () => {
  console.log('[redis] Connected')
})

export default redis

export async function testRedisConnection(): Promise<boolean> {
  try {
    await redis.ping()
    console.log('✅ Redis connected')
    return true
  } catch (err) {
    console.error('❌ Redis connection failed:', err)
    return false
  }
}