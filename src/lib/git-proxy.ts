// Git over HTTPS on the instance's own domain: https://<instance>/<repo>.git.
// Git authenticates with an access token as the password (Basic auth, any
// username), and the request is passed on to the repo in Artifacts with a
// short-lived Artifacts token. These paths skip Cloudflare Access, since Git
// can't sign in through it.
import { env } from 'cloudflare:workers'
import { eq, sql } from 'drizzle-orm'

import { getDb, repositories } from '@/db'
import type { Scope } from './access-tokens'
import { TOKEN_PREFIX, verifyAccessToken } from './access-tokens.server'

// The three endpoints of Git's smart HTTP protocol. The `.git` suffix is
// optional, like on GitHub (repo names can't end in .git, so it's unambiguous).
const GIT_PATH = /^\/([A-Za-z0-9._-]+?)(?:\.git)?\/(info\/refs|git-upload-pack|git-receive-pack)$/

// Headers Git and Artifacts need; everything else (cookies, Access headers) stays here.
const FORWARD_REQUEST_HEADERS = [
  'accept',
  'content-type',
  'content-encoding',
  'git-protocol',
  'user-agent',
]
const FORWARD_RESPONSE_HEADERS = ['content-type', 'content-encoding', 'cache-control', 'expires', 'pragma']

export function isGitRequest(url: URL) {
  return GIT_PATH.test(url.pathname)
}

export async function handleGitRequest(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const [, name, endpoint] = url.pathname.match(GIT_PATH)!
  const service =
    endpoint === 'info/refs' ? url.searchParams.get('service') : endpoint
  if (service !== 'git-upload-pack' && service !== 'git-receive-pack') {
    return text(400, 'Only Git’s smart HTTP protocol is supported. Update Git and try again.')
  }
  const needs: Scope = service === 'git-receive-pack' ? 'write' : 'read'

  const auth = await verifyAccessToken(readPassword(request) ?? '')
  if (!auth) {
    // Git shows this text as "remote:" lines after a rejected password.
    return text(
      401,
      [
        'Sign in with an access token: any username, and the token as the password.',
        `Create one at ${url.origin}/-/settings/tokens`,
      ].join('\n'),
      { 'www-authenticate': 'Basic realm="Luvagit", charset="UTF-8"' },
    )
  }
  if (needs === 'write' && auth.scope !== 'write') {
    return text(403, 'This access token is read-only. Use a token that can push.')
  }

  const db = await getDb()
  const [repo] = await db
    .select({ id: repositories.id, artifactsName: repositories.artifactsName })
    .from(repositories)
    .where(sql`lower(${repositories.name}) = lower(${name})`)
  if (!repo) return text(404, `Repository ${name} not found.`)

  let upstream: Awaited<ReturnType<typeof getUpstream>>
  try {
    upstream = await getUpstream(repo.artifactsName, needs)
  } catch (err) {
    console.error('Opening the repo in Artifacts failed', { repo: repo.artifactsName, err })
    return text(502, 'Couldn’t reach this repo’s Git storage. Try again in a moment.')
  }
  const headers = new Headers({
    authorization: `Basic ${btoa(`x:${upstream.password}`)}`,
  })
  for (const header of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(header)
    if (value) headers.set(header, value)
  }
  const response = await fetch(`${upstream.remote}/${endpoint}${url.search}`, {
    method: request.method,
    headers,
    body: request.method === 'POST' ? request.body : undefined,
  })

  if (!response.ok) {
    console.error('Artifacts rejected a Git request', {
      repo: repo.artifactsName,
      endpoint,
      status: response.status,
    })
  } else if (endpoint === 'git-receive-pack') {
    await db
      .update(repositories)
      .set({ pushedAt: new Date().toISOString() })
      .where(eq(repositories.id, repo.id))
  }

  const responseHeaders = new Headers()
  for (const header of FORWARD_RESPONSE_HEADERS) {
    const value = response.headers.get(header)
    if (value) responseHeaders.set(header, value)
  }
  return new Response(response.body, { status: response.status, headers: responseHeaders })
}

// A clone or push is several requests, so Artifacts tokens are reused within
// this Worker instance until shortly before they expire.
const TOKEN_TTL_SECONDS = 3600
const upstreamCache = new Map<string, { remote: string; password: string; expiresAt: number }>()

async function getUpstream(artifactsName: string, scope: Scope) {
  const key = `${artifactsName}:${scope}`
  const cached = upstreamCache.get(key)
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached

  const repo = await env.ARTIFACTS.get(artifactsName)
  const [info, token] = await Promise.all([
    repo.info(),
    repo.createToken(scope, TOKEN_TTL_SECONDS),
  ]).finally(() => repo[Symbol.dispose]?.())
  const upstream = {
    remote: info.remote.replace(/\/$/, ''),
    // Tokens look like `<secret>?expires=<unix>`; Git auth takes the secret.
    password: token.plaintext.split('?expires=')[0],
    expiresAt: Date.now() + TOKEN_TTL_SECONDS * 1000,
  }
  upstreamCache.set(key, upstream)
  return upstream
}

function readPassword(request: Request) {
  const header = request.headers.get('authorization')
  if (!header?.startsWith('Basic ')) return null
  try {
    const decoded = atob(header.slice(6))
    const separator = decoded.indexOf(':')
    const username = decoded.slice(0, separator)
    const password = decoded.slice(separator + 1)
    // People sometimes paste the token as the username; accept it there too.
    return [password, username].find((value) => value.startsWith(TOKEN_PREFIX)) ?? password
  } catch {
    return null
  }
}

function text(status: number, body: string, headers: Record<string, string> = {}) {
  return new Response(`${body}\n`, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', ...headers },
  })
}
