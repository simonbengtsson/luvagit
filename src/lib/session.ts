import { createServerFn } from '@tanstack/react-start'

import { requireUser } from './auth'

export type SessionUser = { id: string; name: string; email: string }

export const getSession = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{ user: SessionUser; signOutUrl: string | null }> => {
    const { id, name, email } = await requireUser()
    return {
      user: { id, name, email },
      // Access's own sign-out endpoint, on the app's domain. Local dev has no Access.
      signOutUrl: import.meta.env.DEV ? null : '/cdn-cgi/access/logout',
    }
  },
)
