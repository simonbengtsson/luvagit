// The KV namespace Luvaflare binds to every install in an account for data
// the hub and the apps share (see the luvaflare README). Installs without
// the hub don't have it.
import { env } from 'cloudflare:workers'

import type { User } from '@/db'

type SeenMetadata = { lastSeen: string; name?: string }
type InstallMetadata = { lastUsedAt?: string } & Record<string, unknown>

// Records that the user opened this install (seen/<email>/<install>) and
// when the install was last used (lastUsedAt on installs/<install>). At most
// once a day each (or when the name changes), since the KV free tier allows
// 1,000 writes a day. install is the worker name, e.g. luvagit-acme.
export async function recordVisit(install: string, user: User) {
  const kv = (env as { LUVAFLARE_KV?: KVNamespace }).LUVAFLARE_KV
  if (!kv) return

  const now = new Date().toISOString()
  const isToday = (date: string | undefined) => date?.slice(0, 10) === now.slice(0, 10)

  const seenKey = `seen/${user.email.toLowerCase()}/${install}`
  const installKey = `installs/${install}`
  const [seen, entry] = await Promise.all([
    kv.getWithMetadata<SeenMetadata>(seenKey),
    kv.getWithMetadata<InstallMetadata>(installKey),
  ])

  if (!isToday(seen.metadata?.lastSeen) || seen.metadata?.name !== user.name) {
    await kv.put(seenKey, '', { metadata: { lastSeen: now, name: user.name } })
  }
  // The hub writes the entry on install, so keep its fields
  if (entry.metadata && !isToday(entry.metadata.lastUsedAt)) {
    await kv.put(installKey, '', { metadata: { ...entry.metadata, lastUsedAt: now } })
  }
}
