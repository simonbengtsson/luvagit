import { createFileRoute } from '@tanstack/react-router'

import { PageHeader } from '@/components/page-header'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

export const Route = createFileRoute('/-/team')({
  head: () => ({ meta: [{ title: 'Team · Luvagit' }] }),
  component: Team,
})

const members = [
  { name: 'Anna Lind', role: 'Owner', email: 'anna@example.com' },
  { name: 'Erik Berg', role: 'Admin', email: 'erik@example.com' },
  { name: 'Maja Holm', role: 'Developer', email: 'maja@example.com' },
  { name: 'Oskar Nyström', role: 'Developer', email: 'oskar@example.com' },
  { name: 'Sara Ek', role: 'Designer', email: 'sara@example.com' },
  { name: 'Leo Strand', role: 'Viewer', email: 'leo@example.com' },
]

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
}

function Team() {
  return (
    <>
      <PageHeader title="Team" />
      <div className="grid gap-4 p-4 sm:grid-cols-2 md:p-6 xl:grid-cols-3">
        {members.map((member) => (
          <Card key={member.email}>
            <CardContent className="flex items-center gap-3">
              <Avatar className="size-10">
                <AvatarFallback>{initials(member.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{member.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {member.email}
                </p>
              </div>
              <Badge variant="outline">{member.role}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  )
}
