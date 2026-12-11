import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { Trash2 } from 'lucide-react'

import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { createRepo, deleteRepo, listRepos } from '@/lib/artifacts'

export const Route = createFileRoute('/repos')({
  loader: () => listRepos(),
  component: Repos,
})

type Created = Awaited<ReturnType<typeof createRepo>>

function Repos() {
  const { repos, total } = Route.useLoaderData()
  const router = useRouter()
  const [name, setName] = useState('')
  const [created, setCreated] = useState<Created | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onCreate(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    try {
      setCreated(await createRepo({ data: { name } }))
      setName('')
      await router.invalidate()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setPending(false)
    }
  }

  async function onDelete(repoName: string) {
    await deleteRepo({ data: repoName })
    await router.invalidate()
  }

  return (
    <>
      <PageHeader title="Repos" />
      <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        <Card>
          <CardHeader>
            <CardTitle>New repo</CardTitle>
            <CardDescription>
              Stored in Cloudflare Artifacts (namespace “luvagit”).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <form onSubmit={onCreate} className="flex gap-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="my-repo"
                className="max-w-xs"
                required
              />
              <Button type="submit" disabled={pending || !name}>
                Create
              </Button>
            </form>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {created && (
              <div className="rounded-lg border bg-muted/50 p-3 text-sm">
                <p className="mb-1 font-medium">
                  Created {created.name}. Copy the token now, it won't be shown
                  again:
                </p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 font-mono text-xs">
                  <dt className="text-muted-foreground">Remote</dt>
                  <dd className="break-all">{created.remote}</dd>
                  <dt className="text-muted-foreground">Token</dt>
                  <dd className="break-all">{created.token}</dd>
                </dl>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name ({total})</TableHead>
                <TableHead>Default branch</TableHead>
                <TableHead>Last push</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {repos.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center text-muted-foreground"
                  >
                    No repos yet.
                  </TableCell>
                </TableRow>
              )}
              {repos.map((repo) => (
                <TableRow key={repo.id}>
                  <TableCell className="font-medium">{repo.name}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {repo.defaultBranch}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {repo.lastPushAt
                      ? new Date(repo.lastPushAt).toLocaleString()
                      : 'Never'}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${repo.name}`}
                      onClick={() => onDelete(repo.name)}
                    >
                      <Trash2 />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  )
}
