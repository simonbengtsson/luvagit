// People on this instance. Cloudflare Access decides who can sign in; a user
// row is created the first time someone does (see auth.ts).
import { createServerFn } from '@tanstack/react-start'
import { asc, eq } from 'drizzle-orm'

import { getDb, users } from '@/db'
import { requireUser } from './auth'

export type Member = { id: string; name: string; email: string; createdAt: string }

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_NAME_LENGTH = 100

export const listUsers = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Member[]> => {
    await requireUser()
    const db = await getDb()
    return db
      .select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt })
      .from(users)
      .orderBy(asc(users.name))
  },
)

export const updateProfile = createServerFn({ method: 'POST' })
  .validator((data: { name: string }) => ({ name: String(data.name).trim() }))
  .handler(async ({ data }): Promise<Result<null>> => {
    if (!data.name) return { ok: false, error: 'Enter your name.' }
    if (data.name.length > MAX_NAME_LENGTH) {
      return { ok: false, error: `Use a name of ${MAX_NAME_LENGTH} characters or fewer.` }
    }

    const user = await requireUser()
    const db = await getDb()
    await db.update(users).set({ name: data.name }).where(eq(users.id, user.id))
    return { ok: true, value: null }
  })
