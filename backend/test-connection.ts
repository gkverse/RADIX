import "dotenv/config";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("❌ DATABASE_URL is missing in backend/.env");
  process.exit(1);
}

const isLocal =
  databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");

const sql = postgres(databaseUrl, {
  ssl: isLocal ? false : "require",
  prepare: false,
});

const EXPECTED_TABLES = [
  "users",
  "projects",
  "api_key_audit",
  "project_members",
  "slack_workspace_config",
  "deployments",
  "metrics",
  "logs",
  "incidents",
  "incident_comments",
];

async function test() {
  try {
    await sql`SELECT 1`;
    console.log("✅ Connection successful");

    const rows = await sql<{ tablename: string }[]>`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `;
    const existing = rows.map((r) => r.tablename);
    const missing = EXPECTED_TABLES.filter((t) => !existing.includes(t));

    console.log(`📋 Tables in public schema (${existing.length}):`, existing);
    if (missing.length > 0) {
      console.error("❌ Missing tables (run npm run db:migrate):", missing);
      process.exit(1);
    }

    console.log("✅ All 10 RADIX tables are present");
    process.exit(0);
  } catch (err: any) {
    console.error("❌ Connection failed:", err.message);
    process.exit(1);
  } finally {
    await sql.end({ timeout: 2 }).catch(() => {});
  }
}

test();
