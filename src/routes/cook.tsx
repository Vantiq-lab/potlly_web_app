import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { CookShell } from '#/components/shell/CookShell'
import { fetchMyKitchen } from '#/lib/catalog-server'
import { fetchRequestedCount } from '#/lib/orders-server'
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
  // The chef's own kitchen (published or not) and the sidebar's waiting count.
  // Re-runs on each navigation, so the badge stays roughly current.
  loader: async () => {
    const kitchen = await fetchMyKitchen()
    const requested = kitchen
      ? await fetchRequestedCount({ data: kitchen.id })
      : 0
    return { kitchen, requested }
  },
  head: () => ({ meta: [{ title: 'Kitchen console | Potlly' }] }),
  component: () => (
    <CookShell>
      <Outlet />
    </CookShell>
  ),
})
