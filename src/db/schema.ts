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

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Repository = typeof repositories.$inferSelect
export type NewRepository = typeof repositories.$inferInsert
