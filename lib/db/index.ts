import 'server-only'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

// pg already treats prefer/require/verify-ca as verify-full; naming it explicitly keeps
// that behaviour and silences the deprecation warning without changing the env var.
function withExplicitSslMode(connectionString: string | undefined) {
  if (!connectionString) return connectionString
  return connectionString.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, '$1verify-full')
}

export const pool = new Pool({ connectionString: withExplicitSslMode(process.env.DATABASE_URL) })
export const db = drizzle(pool, { schema })
