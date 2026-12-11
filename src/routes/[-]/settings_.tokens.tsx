import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { KeyRound, Trash2, X } from 'lucide-react'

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
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Spinner } from '@/components/ui/spinner'
import {
  type AccessTokenSummary,
  EXPIRY_OPTIONS,
  type Scope,
  createAccessToken,
  listAccessTokens,
  revokeAccessToken,
} from '@/lib/access-tokens'
import { dateTimeFormat, formatRelative } from '@/lib/format'

export const Route = createFileRoute('/-/settings_/tokens')({
  loader: () => listAccessTokens(),
  head: () => ({ meta: [{ title: 'Access tokens · Luvagit' }] }),
  component: AccessTokensPage,
})

function AccessTokensPage() {
  const tokens = Route.useLoaderData()

  return (
    <>
      <PageHeader title="Access tokens" />
      <div className="flex w-full max-w-4xl flex-1 flex-col gap-4 p-4 md:p-6">
        <NewTokenCard />

        {tokens.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <KeyRound />
              </EmptyMedia>
              <EmptyTitle>No access tokens yet</EmptyTitle>
              <EmptyDescription>
                Create one above to clone and push over HTTPS.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="divide-y rounded-lg border">
            {tokens.map((token) => (
              <TokenRow key={token.id} token={token} />
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

function NewTokenCard() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [scope, setScope] = useState<Scope>('write')
  const [expiresInDays, setExpiresInDays] = useState<number | null>(90)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [created, setCreated] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (pending) return
    if (!name.trim()) {
      setError('Give the token a name.')
      return
    }

    setPending(true)
    setError(null)
    try {
      const result = await createAccessToken({
        data: { name, scope, expiresInDays: expiresInDays as 30 | 90 | 365 | null },
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setCreated(result.value.token)
      setName('')
      await router.invalidate()
    } catch (err) {
      console.error('createAccessToken request failed', err)
      setError('Couldn’t create the token. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New access token</CardTitle>
        <CardDescription>
          Git asks for a username and password the first time you clone or push.
          Enter any username and a token as the password. One token works for
          every repo.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="token-name">Name</FieldLabel>
              <Input
                id="token-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError(null)
                }}
                placeholder="Work laptop"
                autoComplete="off"
                maxLength={100}
                aria-invalid={!!error}
                aria-describedby="token-name-hint"
                className="max-w-sm"
              />
              {error ? (
                <FieldError id="token-name-hint">{error}</FieldError>
              ) : (
                <FieldDescription id="token-name-hint">
                  Helps you tell your tokens apart, like the computer it’s on.
                </FieldDescription>
              )}
            </Field>
            <div className="flex flex-wrap gap-4">
              <Field className="w-auto">
                <FieldLabel htmlFor="token-scope">Access</FieldLabel>
                <NativeSelect
                  id="token-scope"
                  value={scope}
                  onChange={(e) => setScope(e.target.value as Scope)}
                >
                  <NativeSelectOption value="write">Clone and push</NativeSelectOption>
                  <NativeSelectOption value="read">Clone only</NativeSelectOption>
                </NativeSelect>
              </Field>
              <Field className="w-auto">
                <FieldLabel htmlFor="token-expiry">Expires after</FieldLabel>
                <NativeSelect
                  id="token-expiry"
                  value={expiresInDays ?? 'never'}
                  onChange={(e) =>
                    setExpiresInDays(e.target.value === 'never' ? null : Number(e.target.value))
                  }
                >
                  {EXPIRY_OPTIONS.map((option) => (
                    <NativeSelectOption key={option.label} value={option.days ?? 'never'}>
                      {option.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <div>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner />}
                {pending ? 'Creating…' : 'Create token'}
              </Button>
            </div>
          </FieldGroup>
        </form>

        {created && (
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle>Copy your new token</CardTitle>
              <CardDescription>
                It won’t be shown again. Paste it as the password when Git asks.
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
            <CardContent>
              <CopyField label="Token" value={created} />
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  )
}

function TokenRow({ token }: { token: AccessTokenSummary }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const expired = token.expiresAt !== null && new Date(token.expiresAt) <= new Date()

  async function onRevoke() {
    setPending(true)
    setError(null)
    try {
      const result = await revokeAccessToken({ data: token.id })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setOpen(false)
      await router.invalidate()
    } catch (err) {
      console.error('revokeAccessToken request failed', err)
      setError('Couldn’t revoke the token. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="min-w-0 truncate font-medium">{token.name}</p>
          {token.scope === 'read' && <Badge variant="outline">Clone only</Badge>}
          {expired && <Badge variant="destructive">Expired</Badge>}
        </div>
        <p className="truncate text-sm text-muted-foreground">
          <code className="font-mono">lvg_…{token.lastFour}</code>
          {' · '}
          {token.lastUsedAt ? `Used ${formatRelative(token.lastUsedAt)}` : 'Never used'}
          {' · '}
          {token.expiresAt === null
            ? 'Never expires'
            : `${expired ? 'Expired' : 'Expires'} ${dateTimeFormat.format(new Date(token.expiresAt))}`}
        </p>
      </div>
      <Button
        variant="outline"
        onClick={() => {
          setError(null)
          setOpen(true)
        }}
      >
        <Trash2 />
        Revoke
      </Button>
      <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke {token.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Git on computers using this token will ask for a new one the next
              time it clones or pushes. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={pending} onClick={onRevoke}>
              {pending && <Spinner />}
              {pending ? 'Revoking…' : 'Revoke token'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}
