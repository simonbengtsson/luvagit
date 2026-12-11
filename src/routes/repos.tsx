import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { Check, Copy, FolderGit2, Trash2, X } from 'lucide-react'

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
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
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
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  createRepo,
  deleteRepo,
  listRepos,
  validateRepoName,
} from '@/lib/artifacts'

export const Route = createFileRoute('/repos')({
  head: () => ({ meta: [{ title: 'Repos · Luvagit' }] }),
  loader: () => listRepos(),
  pendingComponent: ReposPending,
  component: Repos,
})

type Created = { name: string; remote: string; token: string }

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function Repos() {
  const { repos, total } = Route.useLoaderData()

  return (
    <>
      <PageHeader title="Repos" />
      <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        <NewRepoCard />

        {repos.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderGit2 />
              </EmptyMedia>
              <EmptyTitle>No repos yet</EmptyTitle>
              <EmptyDescription>
                Create your first repo above, then clone it and push.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name ({total})</TableHead>
                  <TableHead>Default branch</TableHead>
                  <TableHead>Last push</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {repos.map((repo) => (
                  <TableRow key={repo.id}>
                    <TableCell className="max-w-64 truncate font-medium">
                      {repo.name}
                    </TableCell>
                    <TableCell className="font-mono">
                      {repo.defaultBranch}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {repo.lastPushAt
                        ? dateFormat.format(new Date(repo.lastPushAt))
                        : 'Never'}
                    </TableCell>
                    <TableCell>
                      <DeleteRepoButton name={repo.name} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </>
  )
}

function NewRepoCard() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [touched, setTouched] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [created, setCreated] = useState<Created | null>(null)

  const trimmed = name.trim()
  const validationError = validateRepoName(trimmed)
  const error = (touched && name !== '' ? validationError : null) ?? serverError

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (validationError || pending) return

    setPending(true)
    setServerError(null)
    try {
      const result = await createRepo({ data: { name: trimmed } })
      if (!result.ok) {
        setServerError(result.error)
        return
      }
      setCreated(result.value)
      setName('')
      setTouched(false)
      await router.invalidate()
    } catch (err) {
      console.error('createRepo request failed', err)
      setServerError('Couldn’t create the repo. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New repo</CardTitle>
        <CardDescription>
          Repos are stored in Cloudflare Artifacts.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="repo-name">Name</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="repo-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setServerError(null)
                }}
                onBlur={() => setTouched(true)}
                placeholder="my-repo"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-invalid={!!error}
                aria-describedby="repo-name-hint"
                className="max-w-xs"
              />
              <Button type="submit" disabled={pending}>
                {pending && <Spinner />}
                {pending ? 'Creating…' : 'Create'}
              </Button>
            </div>
            {error ? (
              <FieldError id="repo-name-hint">{error}</FieldError>
            ) : (
              <FieldDescription id="repo-name-hint">
                Letters, numbers, dots, hyphens and underscores.
              </FieldDescription>
            )}
          </Field>
        </form>

        {created && (
          <CreatedRepo repo={created} onDismiss={() => setCreated(null)} />
        )}
      </CardContent>
    </Card>
  )
}

function CreatedRepo({
  repo,
  onDismiss,
}: {
  repo: Created
  onDismiss: () => void
}) {
  return (
    <Card className="bg-muted/50">
      <CardHeader>
        <CardTitle>Created {repo.name}</CardTitle>
        <CardDescription>
          Copy the token now. It won’t be shown again.
        </CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Dismiss"
            onClick={onDismiss}
          >
            <X />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <CopyRow label="Remote" value={repo.remote} />
        <CopyRow label="Token" value={repo.token} />
      </CardContent>
    </Card>
  )
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Copy to clipboard failed', err)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span className="w-16 shrink-0 text-sm text-muted-foreground">
        {label}
      </span>
      <code className="min-w-0 flex-1 truncate rounded-md border bg-background px-2 py-1.5 font-mono text-sm">
        {value}
      </code>
      <Button
        variant="outline"
        size="icon"
        aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
        onClick={copy}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  )
}

function DeleteRepoButton({ name }: { name: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onConfirm() {
    setPending(true)
    setError(null)
    try {
      const result = await deleteRepo({ data: name })
      if (!result.ok) {
        setError(result.error)
        return
      }
      await router.invalidate()
      setOpen(false)
    } catch (err) {
      console.error('deleteRepo request failed', err)
      setError('Couldn’t delete the repo. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Delete ${name}`}
        onClick={() => {
          setError(null)
          setOpen(true)
        }}
      >
        <Trash2 />
      </Button>
      <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the repo, its history and all its access
              tokens. It can’t be undone.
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
    </>
  )
}

function ReposPending() {
  return (
    <>
      <PageHeader title="Repos" />
      <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    </>
  )
}
