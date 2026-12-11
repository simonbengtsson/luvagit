// Personal access tokens: managing them from the settings page. Git sends one
// as the password over HTTPS; the check is in access-tokens.server.ts.
import { createServerFn } from '@tanstack/react-start'
import { and, desc, eq } from 'drizzle-orm'

import { accessTokens, getDb } from '@/db'
import { TOKEN_PREFIX, hashToken } from './access-tokens.server'
import { requireUser } from './auth'


export type Scope = 'read' | 'write'
export const EXPIRY_OPTIONS = [
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '1 year' },
  { days: null, label: 'No expiry' },
] as const
type ExpiryDays = (typeof EXPIRY_OPTIONS)[number]['days']

export type AccessTokenSummary = {
  id: string
  name: string
  lastFour: string
  scope: Scope
  expiresAt: string | null
  lastUsedAt: string | null
  createdAt: string
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

export const listAccessTokens = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AccessTokenSummary[]> => {
    const user = await requireUser()
    const db = await getDb()
    return db
      .select({
        id: accessTokens.id,
        name: accessTokens.name,
        lastFour: accessTokens.lastFour,
        scope: accessTokens.scope,
        expiresAt: accessTokens.expiresAt,
        lastUsedAt: accessTokens.lastUsedAt,
        createdAt: accessTokens.createdAt,
      })
      .from(accessTokens)
      .where(eq(accessTokens.userId, user.id))
      .orderBy(desc(accessTokens.createdAt))
  },
)

export const createAccessToken = createServerFn({ method: 'POST' })
  .validator((data: { name: string; scope: Scope; expiresInDays: ExpiryDays }) => ({
    name: data.name.trim(),
    scope: data.scope === 'read' ? ('read' as const) : ('write' as const),
    expiresInDays: EXPIRY_OPTIONS.some((o) => o.days === data.expiresInDays)
      ? data.expiresInDays
      : 90,
  }))
  .handler(async ({ data }): Promise<Result<{ token: string }>> => {
    if (!data.name) return { ok: false, error: 'Give the token a name.' }
    if (data.name.length > 100) {
      return { ok: false, error: 'Use a name of 100 characters or fewer.' }
    }

    const user = await requireUser()
    const db = await getDb()
    const token = TOKEN_PREFIX + randomString()
    await db.insert(accessTokens).values({
      userId: user.id,
      name: data.name,
      tokenHash: await hashToken(token),
      lastFour: token.slice(-4),
      scope: data.scope,
      expiresAt:
        data.expiresInDays === null
          ? null
          : new Date(Date.now() + data.expiresInDays * 86_400_000).toISOString(),
    })
    return { ok: true, value: { token } }
  })

export const revokeAccessToken = createServerFn({ method: 'POST' })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<Result<null>> => {
    const user = await requireUser()
    const db = await getDb()
    await db
      .delete(accessTokens)
      .where(and(eq(accessTokens.id, id), eq(accessTokens.userId, user.id)))
    return { ok: true, value: null }
  })

function randomString() {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}
