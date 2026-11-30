import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from '@/lib/db/schema'

const globalForDatabase = globalThis as typeof globalThis & { rythuvoicePool?: Pool }

export const pool = globalForDatabase.rythuvoicePool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
})

if (process.env.NODE_ENV !== 'production') globalForDatabase.rythuvoicePool = pool

export const db = drizzle(pool, { schema })
