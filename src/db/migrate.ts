// Applies pending migrations from /migrations inside the Worker.
// Vite bundles the SQL at build time, so this works the same in local dev and
// in production, and a fresh deploy migrates itself on its first request.

const TABLE = '_migrations'

const files = import.meta.glob<string>('/migrations/*/migration.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
})

// Folder names start with a timestamp, so sorting by path gives the right order.
const migrations = Object.entries(files)
  .map(([path, sql]) => ({ name: path.split('/').at(-2)!, sql }))
  .sort((a, b) => a.name.localeCompare(b.name))

export async function applyMigrations(db: D1Database) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ${TABLE} (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`,
    )
    .run()

  const { results } = await db.prepare(`SELECT name FROM ${TABLE}`).all<{ name: string }>()
  const applied = new Set(results.map((row) => row.name))

  for (const migration of migrations) {
    if (applied.has(migration.name)) continue

    const statements = migration.sql
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => db.prepare(s))

    // A D1 batch runs as one transaction: a migration applies fully or not at all.
    await db.batch([
      ...statements,
      db
        .prepare(`INSERT INTO ${TABLE} (name, applied_at) VALUES (?, ?)`)
        .bind(migration.name, new Date().toISOString()),
    ])
    console.log(`Applied migration ${migration.name}`)
  }
}
