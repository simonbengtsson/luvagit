import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import { AppSidebar } from '@/components/app-sidebar'
import { ErrorPage } from '@/components/error-pages'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { listRepos } from '@/lib/repos'
import { getSession } from '@/lib/session'

import appCss from '../styles.css?url'

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;if(mode!=='auto'){document.querySelectorAll('meta[name=theme-color]').forEach(function(m){m.setAttribute('content',resolved==='dark'?'#0a0a0a':'#ffffff')})}}catch(e){}})();`

export const Route = createRootRoute({
  // Shared by the sidebar and the home page. The server entry has already
  // checked sign-in, so getSession only fails if something is broken. Creating or deleting a repo calls
  // router.invalidate(), which reloads it.
  loader: async () => {
    const [session, repos] = await Promise.all([
      getSession(),
      listRepos().catch((err) => {
        console.error('Loading repos failed', err)
        return null
      }),
    ])
    return { ...session, repos }
  },
  staleTime: 30_000,
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Luvagit',
      },
      {
        name: 'description',
        content: 'Self-hosted Git repos on Cloudflare.',
      },
      { property: 'og:title', content: 'Luvagit' },
      {
        property: 'og:description',
        content: 'Self-hosted Git repos on Cloudflare.',
      },
      { property: 'og:image', content: '/og.png' },
      {
        name: 'theme-color',
        content: '#ffffff',
        media: '(prefers-color-scheme: light)',
      },
      {
        name: 'theme-color',
        content: '#0a0a0a',
        media: '(prefers-color-scheme: dark)',
      },
    ],
    links: [
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
  // Errors in the layout itself (sidebar, root loader) replace the whole screen.
  // Errors inside a page use the router's default and keep the sidebar.
  errorComponent: ErrorPage,
})

// Inside the root route's error boundary, unlike the shell below.
function RootLayout() {
  // Collapsed or expanded as last time, from the sidebar's cookie
  const { sidebarOpen } = Route.useLoaderData()
  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <AppSidebar />
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}

// Only the HTML document. Anything here sits outside every error boundary, so
// keep it free of app logic.
function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="antialiased">
        <TooltipProvider>{children}</TooltipProvider>
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
