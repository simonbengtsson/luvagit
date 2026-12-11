import { sql } from 'drizzle-orm'
import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core'
import { index, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

const id = () =>
  text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID())

const now = () => new Date().toISOString()

export const users = sqliteTable('users', {
  id: id(),
  name: text().notNull(),
  email: text().notNull().unique(),
  createdAt: text('created_at').notNull().$defaultFn(now),
})

export const repositories = sqliteTable(
  'repositories',
  {
    id: id(),
    // Shown in the URL: /{name}. Unique across the instance, case-insensitively.
    name: text().notNull(),
    // The repo's name in the Artifacts namespace, which appears in the Git remote URL.
    // Set to `name` on create and never changed, since Artifacts can't rename repos.
    artifactsName: text('artifacts_name').notNull().unique(),
    description: text(),
    // Not used yet: behind Cloudflare Access only people who can sign in see
    // any repo. Public repos would also need Access bypasses and anonymous clones.
    visibility: text({ enum: ['public', 'private'] })
      .notNull()
      .default('private'),
    createdById: text('created_by_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    forkedFromId: text('forked_from_id').references(
      (): AnySQLiteColumn => repositories.id,
      { onDelete: 'set null' },
    ),
    // Copy of Artifacts state, for sorting lists without calling Artifacts per repo.
    pushedAt: text('pushed_at'),
    archivedAt: text('archived_at'),
    createdAt: text('created_at').notNull().$defaultFn(now),
    updatedAt: text('updated_at').notNull().$defaultFn(now).$onUpdateFn(now),
  },
  (t) => [
    uniqueIndex('repositories_name_idx').on(sql`lower(${t.name})`),
    index('repositories_pushed_at_idx').on(t.pushedAt),
  ],
)

// Tokens Git sends as the password over HTTPS (the username is ignored). Only a
// SHA-256 hash is stored; the token itself is shown once, when it's created.
export const accessTokens = sqliteTable(
  'access_tokens',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    // Set by the user to tell tokens apart, like "Work laptop".
    name: text().notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    // Shown in lists as lvg_…a1b2.
    lastFour: text('last_four').notNull(),
    scope: text({ enum: ['read', 'write'] })
      .notNull()
      .default('write'),
    // Null means the token never expires.
    expiresAt: text('expires_at'),
    // Updated at most every few minutes, not on every request.
    lastUsedAt: text('last_used_at'),
    createdAt: text('created_at').notNull().$defaultFn(now),
  },
  (t) => [index('access_tokens_user_id_idx').on(t.userId)],
)

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Repository = typeof repositories.$inferSelect
export type NewRepository = typeof repositories.$inferInsert
export type AccessToken = typeof accessTokens.$inferSelect
export type NewAccessToken = typeof accessTokens.$inferInsert
