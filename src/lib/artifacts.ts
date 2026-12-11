import { createServerFn } from '@tanstack/react-start'
import { env } from 'cloudflare:workers'

export const listRepos = createServerFn({ method: 'GET' }).handler(async () => {
  const { repos, total } = await env.ARTIFACTS.list({ limit: 50 })
  return { repos, total }
})

export const createRepo = createServerFn({ method: 'POST' })
  .validator((data: { name: string; description?: string }) => data)
  .handler(async ({ data }) => {
    const repo = await env.ARTIFACTS.create(data.name, {
      description: data.description || undefined,
    })
    // The token is only returned once, at creation time.
    return { name: repo.name, remote: repo.remote, token: repo.token }
  })

export const deleteRepo = createServerFn({ method: 'POST' })
  .validator((name: string) => name)
  .handler(async ({ data }) => env.ARTIFACTS.delete(data))
