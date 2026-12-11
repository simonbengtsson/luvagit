// Who is signed in. In production, Cloudflare Access signs users in before
// requests reach the Worker, and passes a signed JWT that we verify here. In
// local dev there is no Access, so everyone is the same dev user.
//
// Each instance has its own Access app, so its AUD tag and the team's JWKS URL
// aren't in cloudflare.config.ts: the hub sets them as plain-text vars when it
// installs the instance (see src/hub/provision.ts).
import { getRequest } from '@tanstack/react-start/server'
import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { createRemoteJWKSet, jwtVerify } from 'jose'

import { getDb, users, type User } from '@/db'

const DEV_USER = { email: 'dev@localhost', name: 'Dev User' }

export type AuthResult =
  | { ok: true; user: User }
  | { ok: false; reason: AuthFailure }

/**
 * - not-configured: the instance has no Access settings.
 * - no-token: the request didn't come through Access, e.g. a workers.dev address
 *   or a domain without an Access application.
 * - invalid-token: Access signed the user in, but the token doesn't match this
 *   instance's settings (wrong team domain or AUD tag), or has expired.
 */
export type AuthFailure = 'not-configured' | 'no-token' | 'invalid-token'

// Keyed by request, so the server entry and server functions handling the same
// request share one check.
const cache = new WeakMap<Request, Promise<AuthResult>>()

export function authenticate(request: Request): Promise<AuthResult> {
  let result = cache.get(request)
  if (!result) {
    result = resolve(request)
    cache.set(request, result)
  }
  return result
}

async function resolve(request: Request): Promise<AuthResult> {
  if (import.meta.env.DEV) {
    return { ok: true, user: await findOrCreateUser(DEV_USER) }
  }

  const { CF_ACCESS_AUD: audience, CF_ACCESS_JWKS_URL: jwksUrl } = env as AccessEnv
  if (!audience || !jwksUrl) return { ok: false, reason: 'not-configured' }

  const token =
    request.headers.get('cf-access-jwt-assertion') ??
    readCookie(request, 'CF_Authorization')
  if (!token) return { ok: false, reason: 'no-token' }

  try {
    const { payload } = await jwtVerify(token, getJwks(jwksUrl), {
      issuer: new URL(jwksUrl).origin,
      audience,
    })
    // Service tokens have no email. They're for machines, not app users.
    if (typeof payload.email !== 'string' || !payload.email) {
      return { ok: false, reason: 'invalid-token' }
    }
    const email = payload.email.toLowerCase()
    return { ok: true, user: await findOrCreateUser({ email, name: email.split('@')[0] }) }
  } catch (err) {
    console.warn('Access token rejected', { url: request.url, err })
    return { ok: false, reason: 'invalid-token' }
  }
}

async function findOrCreateUser(identity: { email: string; name: string }): Promise<User> {
  const db = await getDb()
  const byEmail = () => db.select().from(users).where(eq(users.email, identity.email)).limit(1)

  const [existing] = await byEmail()
  if (existing) return existing

  // Two first requests can race; whichever insert loses just reads the winner.
  await db.insert(users).values(identity).onConflictDoNothing({ target: users.email })
  const [created] = await byEmail()
  if (!created) throw new Error(`Couldn't create user ${identity.email}`)
  return created
}

type AccessEnv = { CF_ACCESS_AUD?: string; CF_ACCESS_JWKS_URL?: string }

const jwksByUrl = new Map<string, ReturnType<typeof createRemoteJWKSet>>()

function getJwks(url: string) {
  let jwks = jwksByUrl.get(url)
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(url))
    jwksByUrl.set(url, jwks)
  }
  return jwks
}

function readCookie(request: Request, name: string) {
  const header = request.headers.get('cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return rest.join('=')
  }
  return null
}

/** The signed-in user, for use inside server functions. */
export async function requireUser(): Promise<User> {
  const result = await authenticate(getRequest())
  if (!result.ok) throw new Error('Not signed in')
  return result.user
}
