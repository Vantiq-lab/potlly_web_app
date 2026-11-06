import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { CookShell } from '#/components/shell/CookShell'
import { requireSession } from '#/lib/session'

// UI gate only: RLS and the order RPCs are the real enforcement.
// Role comes from profiles.role (trigger-protected), never user_metadata.
export const Route = createFileRoute('/cook')({
  beforeLoad: ({ context, location }) => {
    requireSession(context.session, location.href)
    if (context.session.role !== 'chef') {
      throw redirect({ to: '/' })
    }
  },
  head: () => ({ meta: [{ title: 'Kitchen console | Potlly' }] }),
  component: () => (
    <CookShell>
      <Outlet />
    </CookShell>
  ),
})
