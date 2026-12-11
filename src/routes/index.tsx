import { useState } from 'react'
import { Link, createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { FolderGit2, Lock, X } from 'lucide-react'

import { CopyField } from '@/components/copy-field'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { formatRelative } from '@/lib/format'
import { validateRepoName } from '@/lib/repo-name'
import { createRepo } from '@/lib/repos'

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'Repos · Luvagit' }] }),
  component: Repos,
})

const rootRoute = getRouteApi('__root__')

type Created = { name: string; remote: string; token: string }

function Repos() {
  const { repos } = rootRoute.useLoaderData()

  return (
    <>
      <PageHeader title="Repos" />
      <div className="flex w-full max-w-4xl flex-1 flex-col gap-4 p-4 md:p-6">
        <NewRepoCard />

        {repos === null ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Couldn’t load repos</EmptyTitle>
              <EmptyDescription>
                Reload the page, or try again in a moment.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : repos.length === 0 ? (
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
          <ul className="divide-y rounded-lg border">
            {repos.map((repo) => (
              <li key={repo.id}>
                <Link
                  to="/$repo"
                  params={{ repo: repo.name }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50"
                >
                  <FolderGit2 className="size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{repo.name}</p>
                  </div>
                  {repo.visibility === 'private' && (
                    <Badge variant="outline">
                      <Lock />
                      Private
                    </Badge>
                  )}
                  <span className="hidden shrink-0 text-sm text-muted-foreground sm:block">
                    {repo.pushedAt
                      ? `Pushed ${formatRelative(repo.pushedAt)}`
                      : `Created ${formatRelative(repo.createdAt)}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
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
      setServerError(
        'Couldn’t create the repo. Check your connection and try again.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Card id="new-repo" className="scroll-mt-4">
      <CardHeader>
        <CardTitle>New repo</CardTitle>
        <CardDescription>
          It’ll be available at /{trimmed || 'name'}.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="repo-name">Name</FieldLabel>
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
                className="max-w-sm"
              />
              {error ? (
                <FieldError id="repo-name-hint">{error}</FieldError>
              ) : (
                <FieldDescription id="repo-name-hint">
                  Letters, numbers, dots, hyphens and underscores.
                </FieldDescription>
              )}
            </Field>
            <div>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner />}
                {pending ? 'Creating…' : 'Create repo'}
              </Button>
            </div>
          </FieldGroup>
        </form>

        {created && (
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle>
                Created{' '}
                <Link to="/$repo" params={{ repo: created.name }} className="underline">
                  {created.name}
                </Link>
              </CardTitle>
              <CardDescription>
                Copy the token now. It won’t be shown again, but you can create
                new ones on the repo page.
              </CardDescription>
              <CardAction>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Dismiss"
                  onClick={() => setCreated(null)}
                >
                  <X />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <CopyField label="Remote" value={created.remote} />
              <CopyField label="Token" value={created.token} />
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  )
}
