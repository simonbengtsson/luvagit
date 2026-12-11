import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

import { requireUser } from './auth'

export type SessionUser = { id: string; name: string; email: string }

export const getSession = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{ user: SessionUser; signOutUrl: string | null; sidebarOpen: boolean }> => {
    const { id, name, email } = await requireUser()
    return {
      user: { id, name, email },
      // Access's own sign-out endpoint, on the app's domain. Local dev has no Access.
      signOutUrl: import.meta.env.DEV ? null : '/cdn-cgi/access/logout',
      // Written by the sidebar when it's toggled (components/ui/sidebar.tsx)
      sidebarOpen: getCookie('sidebar_state') !== 'false',
    }
  },
)
