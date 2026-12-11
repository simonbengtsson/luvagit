import { useState } from 'react'
import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { GitCommitHorizontal, Lock, Trash2 } from 'lucide-react'

import { CopyField } from '@/components/copy-field'
import { PageHeader } from '@/components/page-header'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { formatRelative } from '@/lib/format'
import { deleteRepo, getRepo } from '@/lib/repos'

export const Route = createFileRoute('/$repo')({
  loader: ({ params }) => getRepo({ data: params.repo }),
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.repo.name ?? 'Repo'} · Luvagit` }],
  }),
  pendingComponent: RepoPending,
  component: RepoPage,
})

function RepoPage() {
  const { repo, cloneUrl, git } = Route.useLoaderData()

  return (
    <>
      <PageHeader title={repo.name} />
      <div className="flex w-full max-w-4xl flex-1 flex-col gap-4 p-4 md:p-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-xl font-semibold">{repo.name}</h2>
            {repo.visibility === 'private' && (
              <Badge variant="outline">
                <Lock />
                Private
              </Badge>
            )}
          </div>
        </div>

        {git ? (
          <>
            <CloneCard cloneUrl={cloneUrl} />
            <CommitsCard commits={git.commits} />
          </>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Git storage unavailable</CardTitle>
              <CardDescription>
                We couldn’t reach this repo’s Git storage. Try again in a moment.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        <DangerZone id={repo.id} name={repo.name} />
      </div>
    </>
  )
}

function CloneCard({ cloneUrl }: { cloneUrl: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Clone</CardTitle>
        <CardDescription>
          The first time, Git asks for a username and password. Enter any
          username, like <code className="font-mono">token</code>, and an{' '}
          <Link to="/-/settings/tokens" className="underline underline-offset-4 hover:text-foreground">
            access token
          </Link>{' '}
          as the password.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <CopyField label="URL" value={cloneUrl} />
        <CopyField label="Clone" value={`git clone ${cloneUrl}`} />
      </CardContent>
    </Card>
  )
}

type Commit = { hash: string; message: string; author: string; committedAt: string }

function CommitsCard({ commits }: { commits: Commit[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent commits</CardTitle>
      </CardHeader>
      <CardContent>
        {commits.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <GitCommitHorizontal />
              </EmptyMedia>
              <EmptyTitle>No commits yet</EmptyTitle>
              <EmptyDescription>
                Clone the repo above, add a commit and push.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="divide-y">
            {commits.map((commit) => (
              <li key={commit.hash} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {commit.message.split('\n')[0]}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {commit.author} · {formatRelative(commit.committedAt)}
                  </p>
                </div>
                <code className="shrink-0 font-mono text-sm text-muted-foreground">
                  {commit.hash.slice(0, 7)}
                </code>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function DangerZone({ id, name }: { id: string; name: string }) {
  const navigate = useNavigate()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onConfirm() {
    setPending(true)
    setError(null)
    try {
      const result = await deleteRepo({ data: id })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setOpen(false)
      await router.invalidate()
      await navigate({ to: '/' })
    } catch (err) {
      console.error('deleteRepo request failed', err)
      setError('Couldn’t delete the repo. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle>Delete repo</CardTitle>
        <CardDescription>
          Permanently deletes the repo and its history.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          variant="destructive"
          onClick={() => {
            setError(null)
            setOpen(true)
          }}
        >
          <Trash2 />
          Delete repo
        </Button>
        <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes the repo and its history. It can’t be
                undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={pending}
                onClick={onConfirm}
              >
                {pending && <Spinner />}
                {pending ? 'Deleting…' : 'Delete repo'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}

function RepoPending() {
  return (
    <>
      <PageHeader title="" />
      <div className="flex w-full max-w-4xl flex-1 flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    </>
  )
}
