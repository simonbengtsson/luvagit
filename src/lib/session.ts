import { createServerFn } from '@tanstack/react-start'
import { getCookie, getRequest } from '@tanstack/react-start/server'
import { waitUntil } from 'cloudflare:workers'

import { requireUser } from './auth'
import { recordVisit } from './luvaflare-kv'

export type SessionUser = { id: string; name: string; email: string }

export const getSession = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{ user: SessionUser; signOutUrl: string | null; sidebarOpen: boolean }> => {
    const user = await requireUser()
    // Installs from the hub live at luvagit-<slug>.*.workers.dev
    const install = new URL(getRequest().url).hostname.split('.')[0]
    waitUntil(recordVisit(install, user))
    const { id, name, email } = user
    return {
      user: { id, name, email },
      // Access's own sign-out endpoint, on the app's domain. Local dev has no Access.
      signOutUrl: import.meta.env.DEV ? null : '/cdn-cgi/access/logout',
      // Written by the sidebar when it's toggled (components/ui/sidebar.tsx)
      sidebarOpen: getCookie('sidebar_state') !== 'false',
    }
  },
)
