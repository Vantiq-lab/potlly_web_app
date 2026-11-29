import { Outlet, createFileRoute } from '@tanstack/react-router'
import { StoreShell } from '#/components/shell/StoreShell'
import { fetchAreaId } from '#/lib/area'
import { fetchCatalog } from '#/lib/catalog-server'
import { useOrderMessagesLive } from '#/lib/order-messages-client'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/_store')({
  // Published kitchens + dishes for every storefront page (mobile loads the
  // catalog once too), plus the customer's chosen city from its cookie.
  // Children read these with useCatalog() / useArea().
  loader: async () => {
    const [catalog, areaId] = await Promise.all([fetchCatalog(), fetchAreaId()])
    return { ...catalog, areaId }
  },
  staleTime: 60_000,
  component: StoreLayout,
})

function StoreLayout() {
  // Keeps recent order threads live for unread badges while signed in.
  const userId = useSession()?.userId
  useOrderMessagesLive(userId ? { kind: 'customer', userId } : null)
  return (
    <StoreShell>
      <Outlet />
    </StoreShell>
  )
}
