import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { env } from 'cloudflare:workers'
import { desc, eq, sql } from 'drizzle-orm'

import { getDb, repositories } from '@/db'
import type { Repository } from '@/db'
import { validateRepoName } from './repo-name'

type Result<T> = { ok: true; value: T } | { ok: false; error: string }
type Visibility = Repository['visibility']

function errorCode(err: unknown) {
  return typeof err === 'object' && err && 'code' in err
    ? String((err as { code: unknown }).code)
    : undefined
}

function byName(name: string) {
  return sql`lower(${repositories.name}) = lower(${name})`
}

/** Opens a repo in Artifacts and releases the handle afterwards. */
async function withArtifactsRepo<T>(
  artifactsName: string,
  fn: (repo: ArtifactsRepo) => Promise<T>,
): Promise<T> {
  const repo = await env.ARTIFACTS.get(artifactsName)
  try {
    return await fn(repo)
  } finally {
    repo[Symbol.dispose]?.()
  }
}

async function findById(id: string) {
  const db = await getDb()
  const [repo] = await db
    .select({ artifactsName: repositories.artifactsName })
    .from(repositories)
    .where(eq(repositories.id, id))
  return repo
}

export const listRepos = createServerFn({ method: 'GET' }).handler(async () => {
  const db = await getDb()
  return db
    .select()
    .from(repositories)
    .orderBy(
      sql`${repositories.pushedAt} IS NULL`,
      desc(repositories.pushedAt),
      desc(repositories.createdAt),
    )
})

export const getRepo = createServerFn({ method: 'GET' })
  .validator((name: string) => name)
  .handler(async ({ data: name }) => {
    const db = await getDb()
    const [repo] = await db.select().from(repositories).where(byName(name))
    if (!repo) throw notFound()

    try {
      return await withArtifactsRepo(repo.artifactsName, async (git) => {
        const [info, commits] = await Promise.all([
          git.info(),
          git.log({ limit: 20 }),
        ])
        return {
          repo,
          git: {
            remote: info.remote,
            defaultBranch: info.defaultBranch,
            commits: commits.map((c) => ({
              hash: c.hash,
              message: c.message,
              author: c.author.name,
              committedAt: new Date(c.committedAt * 1000).toISOString(),
            })),
          },
        }
      })
    } catch (err) {
      console.error('getRepo: Artifacts lookup failed', { id: repo.id, err })
      return { repo, git: null }
    }
  })

export const createRepo = createServerFn({ method: 'POST' })
  .validator(
    (data: { name: string; visibility?: Visibility }) => ({
      name: data.name.trim(),
      visibility: data.visibility === 'public' ? 'public' : 'private',
    }) as const,
  )
  .handler(
    async ({
      data,
    }): Promise<Result<{ name: string; remote: string; token: string }>> => {
      const invalid = validateRepoName(data.name)
      if (invalid) return { ok: false, error: invalid }

      const db = await getDb()
      const taken = await db
        .select({ id: repositories.id })
        .from(repositories)
        .where(byName(data.name))
      if (taken.length)
        return { ok: false, error: 'A repo with that name already exists.' }

      const [row] = await db
        .insert(repositories)
        .values({ ...data, artifactsName: data.name })
        .returning({ id: repositories.id, name: repositories.name })

      try {
        const git = await env.ARTIFACTS.create(data.name)
        // The token is only returned once, at creation time.
        return {
          ok: true,
          value: { name: row.name, remote: git.remote, token: git.token },
        }
      } catch (err) {
        // Don't leave a row behind that points at no Git storage.
        await db.delete(repositories).where(eq(repositories.id, row.id))
        if (errorCode(err) === 'ALREADY_EXISTS') {
          // Git storage with this name exists but isn't linked to any repo here.
          console.error('createRepo: orphaned Artifacts repo', { name: data.name })
          return {
            ok: false,
            error: 'That name can’t be used right now. Try another one.',
          }
        }
        console.error('createRepo: Artifacts create failed', {
          id: row.id,
          code: errorCode(err),
          err,
        })
        return { ok: false, error: 'Couldn’t create the repo. Please try again.' }
      }
    },
  )

export const deleteRepo = createServerFn({ method: 'POST' })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<Result<null>> => {
    try {
      const db = await getDb()
      const repo = await findById(id)
      if (!repo) return { ok: true, value: null }
      // `false` means it was already gone from Artifacts, which is fine.
      await env.ARTIFACTS.delete(repo.artifactsName)
      await db.delete(repositories).where(eq(repositories.id, id))
      return { ok: true, value: null }
    } catch (err) {
      console.error('deleteRepo failed', { id, code: errorCode(err), err })
      return { ok: false, error: 'Couldn’t delete the repo. Please try again.' }
    }
  })

export const createAccessToken = createServerFn({ method: 'POST' })
  .validator((data: { id: string; scope: 'read' | 'write' }) => data)
  .handler(
    async ({
      data,
    }): Promise<Result<{ token: string; scope: string; expiresAt: string }>> => {
      try {
        const repo = await findById(data.id)
        if (!repo) return { ok: false, error: 'This repo no longer exists.' }
        const token = await withArtifactsRepo(repo.artifactsName, (git) =>
          git.createToken(data.scope),
        )
        return {
          ok: true,
          value: {
            token: token.plaintext,
            scope: token.scope,
            expiresAt: token.expiresAt,
          },
        }
      } catch (err) {
        console.error('createAccessToken failed', {
          id: data.id,
          code: errorCode(err),
          err,
        })
        return {
          ok: false,
          error: 'Couldn’t create an access token. Please try again.',
        }
      }
    },
  )
