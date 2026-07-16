import postgres from 'postgres'

const sql = postgres(process.env.DATABASE_URL!, { 
  ssl: 'require'
})

async function test() {
  try {
    const result = await sql`SELECT 1`
    console.log('✅ Connection successful')
    process.exit(0)
  } catch (err: any) {
    console.error('❌ Connection failed:', err.message)
    process.exit(1)
  }
}

test()