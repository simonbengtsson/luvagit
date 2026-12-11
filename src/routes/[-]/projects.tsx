import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'

import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export const Route = createFileRoute('/-/projects')({
  head: () => ({ meta: [{ title: 'Projects · Luvagit' }] }),
  component: Projects,
})

const projects = [
  { name: 'Web app', status: 'Active', branch: 'main', updated: '5 min ago' },
  { name: 'API', status: 'Active', branch: 'release/2.4', updated: '3 h ago' },
  { name: 'Auth', status: 'In review', branch: 'fix/login-redirect', updated: '1 h ago' },
  { name: 'Docs', status: 'Paused', branch: 'main', updated: '2 weeks ago' },
  { name: 'Mobile', status: 'Archived', branch: 'main', updated: '3 months ago' },
]

const statusVariant = {
  Active: 'default',
  'In review': 'secondary',
  Paused: 'outline',
  Archived: 'ghost',
} as const

function Projects() {
  return (
    <>
      <PageHeader title="Projects" />
      <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        <div className="flex items-center gap-2">
          <Input placeholder="Filter projects…" className="max-w-xs" />
          <Button className="ml-auto">
            <Plus />
            New project
          </Button>
        </div>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead className="text-right">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.name}>
                  <TableCell className="font-medium">{project.name}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        statusVariant[
                          project.status as keyof typeof statusVariant
                        ]
                      }
                    >
                      {project.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {project.branch}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {project.updated}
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
