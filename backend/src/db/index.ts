import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is required");
}

const isLocalDb =
  databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");

// Single shared PostgreSQL pool for the entire backend.
// prepare: false is required when connecting through Supabase PgBouncer (port 6543).
export const sql = postgres(databaseUrl, {
  ssl: !isLocalDb ? "require" : false,
  prepare: false,
  max: 10,
});

export const db = drizzle(sql, { schema });

/**
 * Verifies database connectivity on startup or diagnostic scripts.
 */
export async function testDbConnection(): Promise<boolean> {
  try {
    await sql`SELECT 1`;
    console.log("✅ Database connected");
    return true;
  } catch (err) {
    console.error("❌ Database connection failed:", err);
    return false;
  }
}
