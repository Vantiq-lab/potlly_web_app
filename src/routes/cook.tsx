import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { CookShell } from '#/components/shell/CookShell'
import { fetchMyKitchen } from '#/lib/catalog-server'
import { fetchRequestedCount } from '#/lib/orders-server'
import { fetchNewKitchenRequestCount } from '#/lib/custom-requests-server'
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
  // The chef's own kitchen (published or not) and the sidebar's counts:
  // orders waiting for a reply, and new custom requests.
  // Re-runs on each navigation, so the badges stay roughly current.
  loader: async () => {
    const [kitchen, newRequests] = await Promise.all([
      fetchMyKitchen(),
      fetchNewKitchenRequestCount(),
    ])
    const requested = kitchen
      ? await fetchRequestedCount({ data: kitchen.id })
      : 0
    return { kitchen, requested, newRequests }
  },
  head: () => ({ meta: [{ title: 'Kitchen console | Potlly' }] }),
  component: () => (
    <CookShell>
      <Outlet />
    </CookShell>
  ),
})
