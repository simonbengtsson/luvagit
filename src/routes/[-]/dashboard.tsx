import { createFileRoute } from '@tanstack/react-router'
import { Activity, FolderKanban, GitCommit, Users } from 'lucide-react'

import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const Route = createFileRoute('/-/dashboard')({
  head: () => ({ meta: [{ title: 'Dashboard · Luvagit' }] }),
  component: Dashboard,
})

const stats = [
  { label: 'Projects', value: '12', change: '+2 this month', icon: FolderKanban },
  { label: 'Commits', value: '1,284', change: '+18% vs last week', icon: GitCommit },
  { label: 'Team members', value: '8', change: '+1 this month', icon: Users },
  { label: 'Uptime', value: '99.98%', change: 'Last 30 days', icon: Activity },
]

const activity = [
  { who: 'Anna', what: 'merged “Add billing page”', project: 'Web app', when: '5 min ago' },
  { who: 'Erik', what: 'opened “Fix login redirect”', project: 'Auth', when: '1 h ago' },
  { who: 'Maja', what: 'deployed v2.4.0', project: 'API', when: '3 h ago' },
  { who: 'Oskar', what: 'commented on “Dark mode”', project: 'Web app', when: 'Yesterday' },
]

function Dashboard() {
  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardHeader>
                <CardDescription className="flex items-center justify-between">
                  {stat.label}
                  <stat.icon className="size-4" />
                </CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {stat.value}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {stat.change}
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>What the team has been up to.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {activity.map((item) => (
                <li
                  key={item.what}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <span>
                    <span className="font-medium">{item.who}</span> {item.what}
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <Badge variant="secondary">{item.project}</Badge>
                    <span className="text-muted-foreground">{item.when}</span>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
