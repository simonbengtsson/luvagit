import { createServerFn } from '@tanstack/react-start'
import { env } from 'cloudflare:workers'

/** Artifacts allows letters, numbers, dots, hyphens and underscores. */
export const REPO_NAME_PATTERN = /^[A-Za-z0-9._-]+$/
export const REPO_NAME_MAX_LENGTH = 100

/** Returns a user-facing problem with the name, or null if it's valid. */
export function validateRepoName(name: string): string | null {
  if (!name) return 'Enter a name.'
  if (name.length > REPO_NAME_MAX_LENGTH)
    return `Use at most ${REPO_NAME_MAX_LENGTH} characters.`
  if (!REPO_NAME_PATTERN.test(name))
    return 'Use only letters, numbers, dots, hyphens and underscores.'
  return null
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

function errorCode(err: unknown) {
  return typeof err === 'object' && err && 'code' in err
    ? String((err as { code: unknown }).code)
    : undefined
}

export const listRepos = createServerFn({ method: 'GET' }).handler(async () => {
  const { repos, total } = await env.ARTIFACTS.list({ limit: 50 })
  return { repos, total }
})

export const createRepo = createServerFn({ method: 'POST' })
  .validator((data: { name: string }) => ({ name: data.name.trim() }))
  .handler(
    async ({
      data,
    }): Promise<Result<{ name: string; remote: string; token: string }>> => {
      const invalid = validateRepoName(data.name)
      if (invalid) return { ok: false, error: invalid }

      try {
        const repo = await env.ARTIFACTS.create(data.name)
        // The token is only returned once, at creation time.
        return {
          ok: true,
          value: { name: repo.name, remote: repo.remote, token: repo.token },
        }
      } catch (err) {
        const code = errorCode(err)
        if (code === 'ALREADY_EXISTS')
          return { ok: false, error: 'A repo with that name already exists.' }
        if (code === 'INVALID_REPO_NAME')
          return { ok: false, error: 'That name isn’t allowed.' }
        console.error('createRepo failed', { name: data.name, code, err })
        return {
          ok: false,
          error: 'Couldn’t create the repo. Please try again.',
        }
      }
    },
  )

export const deleteRepo = createServerFn({ method: 'POST' })
  .validator((name: string) => name)
  .handler(async ({ data }): Promise<Result<null>> => {
    try {
      await env.ARTIFACTS.delete(data)
      return { ok: true, value: null }
    } catch (err) {
      console.error('deleteRepo failed', { name: data, code: errorCode(err), err })
      return { ok: false, error: 'Couldn’t delete the repo. Please try again.' }
    }
  })
