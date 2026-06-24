import { Pool, QueryResultRow } from 'pg'
import { readFileSync } from 'fs'
import { join } from 'path'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required')
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
})

export async function query<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params?: unknown[]
) {
  return pool.query<T>(sql, params)
}

const MIGRATIONS_DIR = join(__dirname, 'migrations')

export async function runMigrations(): Promise<void> {
  const files = [
    '001_create_sites.sql',
    '002_create_events.sql',
    '003_create_sessions.sql',
  ]
  for (const file of files) {
    const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8')
    await pool.query(sql)
    console.log(`[db] migration applied: ${file}`)
  }
}
