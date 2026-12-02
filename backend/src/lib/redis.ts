import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL?.trim();

// Only connect to Redis when REDIS_URL is explicitly configured.
// Rate limiters currently use express-rate-limit's in-memory store, and API key
// validation falls back directly to PostgreSQL when Redis is unavailable.
const redis = redisUrl
  ? new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 500, 2000)),
    })
  : null;

if (redis) {
  redis.on("error", (err) => {
    console.warn("[redis] Connection warning:", err.message);
  });

  redis.on("connect", () => {
    console.log("[redis] Connected");
  });
}

export default redis;

export async function getRedisValue(key: string): Promise<string | null> {
  if (!redis) return null;
  try {
    if (redis.status === "wait") await redis.connect();
    return await redis.get(key);
  } catch {
    return null;
  }
}

export async function setRedisValue(
  key: string,
  ttlSeconds: number,
  value: string,
): Promise<void> {
  if (!redis) return;
  try {
    if (redis.status === "wait") await redis.connect();
    await redis.setex(key, ttlSeconds, value);
  } catch {
    // Non-fatal cache miss
  }
}

export async function testRedisConnection(): Promise<boolean> {
  if (!redis) {
    console.log("ℹ️ REDIS_URL not set — running without Redis cache");
    return false;
  }
  try {
    if (redis.status === "wait") await redis.connect();
    await redis.ping();
    console.log("✅ Redis connected");
    return true;
  } catch (err: any) {
    console.error("❌ Redis connection failed:", err.message);
    return false;
  }
}
