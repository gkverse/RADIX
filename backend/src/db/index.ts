import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

// Create PostgreSQL connection
const client = postgres(process.env.DATABASE_URL || '')

// Export drizzle instance - use this throughout the app
export const db = drizzle(client, { schema })

/**
 * Test database connection
 * Call this during startup to verify connection works
 */
export async function testDbConnection(): Promise<boolean> {
  try {
    await client`SELECT 1`
    console.log('✅ Database connected')
    return true
  } catch (err) {
    console.error('❌ Database connection failed:', err)
    return false
  }
}