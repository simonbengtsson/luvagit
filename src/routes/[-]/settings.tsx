import { useState } from 'react'
import { Link, createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { KeyRound } from 'lucide-react'

import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { MAX_NAME_LENGTH, updateProfile } from '@/lib/users'

export const Route = createFileRoute('/-/settings')({
  head: () => ({ meta: [{ title: 'Settings · Luvagit' }] }),
  component: Settings,
})

const rootRoute = getRouteApi('__root__')

function Settings() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex w-full max-w-2xl flex-col gap-4 p-4 md:p-6">
        <ProfileCard />

        <Card>
          <CardHeader>
            <CardTitle>Access tokens</CardTitle>
            <CardDescription>
              Git asks for a username and password when you clone or push over
              HTTPS. Enter any username and an access token as the password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" render={<Link to="/-/settings/tokens" />}>
              <KeyRound />
              Manage access tokens
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

function ProfileCard() {
  const router = useRouter()
  const { user } = rootRoute.useLoaderData()
  const [name, setName] = useState(user.name)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (pending) return
    if (!name.trim()) {
      setError('Enter your name.')
      return
    }

    setPending(true)
    setError(null)
    try {
      const result = await updateProfile({ data: { name } })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setName(name.trim())
      setSaved(true)
      // The sidebar shows the name too
      await router.invalidate()
    } catch (err) {
      console.error('updateProfile request failed', err)
      setError('Couldn’t save your name. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>How others on this instance see you.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError(null)
                  setSaved(false)
                }}
                autoComplete="name"
                maxLength={MAX_NAME_LENGTH}
                aria-invalid={!!error}
                aria-describedby={error ? 'name-error' : undefined}
                className="max-w-sm"
              />
              {error && <FieldError id="name-error">{error}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                type="email"
                value={user.email}
                readOnly
                aria-describedby="email-hint"
                className="max-w-sm"
              />
              <FieldDescription id="email-hint">
                From your Cloudflare sign-in, so it can’t be changed here.
              </FieldDescription>
            </Field>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending}>
                {pending && <Spinner />}
                {pending ? 'Saving…' : 'Save'}
              </Button>
              <p role="status" className="text-sm text-muted-foreground">
                {saved ? 'Saved.' : ''}
              </p>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
