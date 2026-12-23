import 'server-only'
import { Pool, type QueryResultRow } from 'pg'

// Conservé sur globalThis : le rechargement à chaud ouvrirait sinon de nouvelles connexions.
const store = globalThis as unknown as { tccPool?: Pool }

function pool() {
  if (!store.tccPool) {
    store.tccPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 10_000 })
    store.tccPool.on('error', (error) => console.error('db', (error as { code?: string }).code ?? 'unknown'))
  }
  return store.tccPool
}

export async function query<T extends QueryResultRow>(sql: string, values: unknown[] = []) {
  return (await pool().query<T>(sql, values)).rows
}
