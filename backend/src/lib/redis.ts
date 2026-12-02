import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL?.trim();

export interface BullMQConnectionConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  db?: number;
  tls?: Record<string, never>;
  maxRetriesPerRequest: null;
  enableReadyCheck: boolean;
}

/**
 * Parses REDIS_URL into a BullMQ-compatible connection config.
 * Supports both redis:// (local/WSL/Memurai) and rediss:// (Upstash/TLS).
 */
export function getBullMQConnectionOptions(): BullMQConnectionConfig | null {
  if (!redisUrl) return null;
  try {
    const parsed = new URL(redisUrl);
    const dbSegment = parsed.pathname.replace("/", "");
    const db = dbSegment ? Number(dbSegment) : undefined;
    return {
      host: parsed.hostname || "127.0.0.1",
      port: parsed.port ? Number(parsed.port) : 6379,
      ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
      ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
      ...(db !== undefined && !Number.isNaN(db) ? { db } : {}),
      ...(parsed.protocol === "rediss:" ? { tls: {} } : {}),
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    };
  } catch {
    return null;
  }
}

// Non-blocking cache client for fast API key lookups (falls back to DB if unavailable).
const redis = redisUrl
  ? new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 500, 2000)),
    })
  : null;

let loggedUnavailable = false;
let redisAvailable = false;

if (redis) {
  redis.on("error", (err) => {
    redisAvailable = false;
    if (!loggedUnavailable) {
      loggedUnavailable = true;
      console.warn(
        `[redis] Unavailable (${err.message || "connection error"}) — running with fallback`,
      );
    }
  });

  redis.on("connect", () => {
    loggedUnavailable = false;
    redisAvailable = true;
    console.log("[redis] Connected");
  });

  redis.on("close", () => {
    redisAvailable = false;
  });
}

export function isRedisAvailable(): boolean {
  return Boolean(redis && redisAvailable && redis.status === "ready");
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
    console.log("ℹ️ REDIS_URL not set — running without Redis/BullMQ");
    return false;
  }
  try {
    if (redis.status === "wait") await redis.connect();
    await redis.ping();
    redisAvailable = true;
    console.log("✅ Redis connected");
    return true;
  } catch (err: any) {
    redisAvailable = false;
    console.warn(`⚠️ Redis connection failed (${err.message}) — falling back to cron polling`);
    return false;
  }
}
