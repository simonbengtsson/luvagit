import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { PageHeader } from '@/components/page-header'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { dateFormat, initials } from '@/lib/format'
import { listUsers } from '@/lib/users'

export const Route = createFileRoute('/-/team')({
  loader: () => listUsers(),
  head: () => ({ meta: [{ title: 'Team · Luvagit' }] }),
  component: Team,
})

const rootRoute = getRouteApi('__root__')

function Team() {
  const members = Route.useLoaderData()
  const { user } = rootRoute.useLoaderData()

  return (
    <>
      <PageHeader title="Team" />
      <div className="flex w-full max-w-4xl flex-col gap-4 p-4 md:p-6">
        <p className="text-sm text-muted-foreground">
          Everyone who has signed in to this instance. Who can sign in is set in
          Cloudflare Access.
        </p>
        <ul className="divide-y rounded-lg border">
          {members.map((member) => (
            <li key={member.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar className="size-9">
                <AvatarFallback>{initials(member.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="min-w-0 truncate font-medium">{member.name}</p>
                  {member.id === user.id && <Badge variant="outline">You</Badge>}
                </div>
                <p className="truncate text-sm text-muted-foreground">{member.email}</p>
              </div>
              <p className="hidden shrink-0 text-sm text-muted-foreground sm:block">
                Joined {dateFormat.format(new Date(member.createdAt))}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
