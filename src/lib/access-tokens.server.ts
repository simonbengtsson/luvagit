// Checking the access tokens Git sends (see git-proxy.ts). Only a SHA-256 hash
// is stored, so a token is shown once, when it's created. It's fully random, so
// a fast hash without a salt is enough. Server-only: it reads the database.
import { eq } from 'drizzle-orm'

import { accessTokens, getDb, users, type User } from '@/db'
import type { Scope } from './access-tokens'

export const TOKEN_PREFIX = 'lvg_'
// last_used_at is for spotting unused tokens, so a few minutes off is fine and
// saves a database write on every Git request.
const LAST_USED_PRECISION_MS = 5 * 60 * 1000

/** The user and scope for a token Git sent, or null if it's unknown or expired. */
export async function verifyAccessToken(
  token: string,
): Promise<{ user: User; scope: Scope } | null> {
  if (!token.startsWith(TOKEN_PREFIX)) return null

  const db = await getDb()
  const [row] = await db
    .select({ token: accessTokens, user: users })
    .from(accessTokens)
    .innerJoin(users, eq(users.id, accessTokens.userId))
    .where(eq(accessTokens.tokenHash, await hashToken(token)))
  if (!row) return null
  if (row.token.expiresAt && new Date(row.token.expiresAt) <= new Date()) return null

  const lastUsed = row.token.lastUsedAt ? Date.parse(row.token.lastUsedAt) : 0
  if (Date.now() - lastUsed > LAST_USED_PRECISION_MS) {
    await db
      .update(accessTokens)
      .set({ lastUsedAt: new Date().toISOString() })
      .where(eq(accessTokens.id, row.token.id))
  }

  return { user: row.user, scope: row.token.scope }
}

export async function hashToken(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
