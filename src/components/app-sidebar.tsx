import { Link, getRouteApi, useRouterState } from '@tanstack/react-router'
import {
  ChevronsUpDown,
  FolderGit2,
  FolderKanban,
  GitBranch,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Users,
} from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'

export const navItems = [
  { title: 'Repos', to: '/', icon: GitBranch },
  { title: 'Dashboard', to: '/-/dashboard', icon: LayoutDashboard },
  { title: 'Projects', to: '/-/projects', icon: FolderKanban },
  { title: 'Team', to: '/-/team', icon: Users },
  { title: 'Settings', to: '/-/settings', icon: Settings },
] as const

const rootRoute = getRouteApi('__root__')

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { repos, user, signOutUrl } = rootRoute.useLoaderData()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link to="/" />}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <GitBranch className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">Luvagit</span>
                <span className="truncate text-xs text-muted-foreground">
                  Demo workspace
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    isActive={
pathname === item.to
                    }
                    tooltip={item.title}
                    render={<Link to={item.to} />}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Names alone don't work as icons, so the list hides when collapsed. */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Repositories</SidebarGroupLabel>
          <SidebarGroupAction
            title="New repo"
            render={<Link to="/" hash="new-repo" />}
          >
            <Plus />
            <span className="sr-only">New repo</span>
          </SidebarGroupAction>
          <SidebarGroupContent>
            <SidebarMenu>
              {repos?.map((repo) => (
                <SidebarMenuItem key={repo.id}>
                  <SidebarMenuButton
                    isActive={
                      decodeURIComponent(pathname).toLowerCase() ===
                      `/${repo.name}`.toLowerCase()
                    }
                    render={<Link to="/$repo" params={{ repo: repo.name }} />}
                  >
                    <FolderGit2 />
                    <span>{repo.name}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {repos?.length === 0 && (
                <p className="px-2 py-1 text-sm text-muted-foreground">
                  No repos yet.
                </p>
              )}
              {repos === null && (
                <p className="px-2 py-1 text-sm text-muted-foreground">
                  Couldn’t load repos.
                </p>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<SidebarMenuButton size="lg" />}
              >
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg">
                    {initials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                </div>
                <ChevronsUpDown className="ml-auto size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuItem render={<Link to="/-/settings" />}>
                  <Settings />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem render={<Link to="/-/settings/tokens" />}>
                  <KeyRound />
                  Access tokens
                </DropdownMenuItem>
                {signOutUrl && (
                  <>
                    <DropdownMenuSeparator />
                    {/* A full page load: Access handles sign-out on its own endpoint. */}
                    <DropdownMenuItem render={<a href={signOutUrl} />}>
                      <LogOut />
                      Sign out
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function initials(name: string) {
  const parts = name.split(/[\s._-]+/).filter(Boolean)
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase()
}
