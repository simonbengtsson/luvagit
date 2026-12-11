import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'

import { applyMigrations } from './migrate'
import { relations } from './relations'

const db = drizzle(env.DB, { relations })

let migrated: Promise<void> | undefined

/** Returns the database, applying pending migrations once per Worker instance. */
export async function getDb() {
  migrated ??= applyMigrations(env.DB).catch((err) => {
    migrated = undefined // retry on the next request
    throw err
  })
  await migrated
  return db
}

export * from './schema'
