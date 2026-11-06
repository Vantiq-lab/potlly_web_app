import { Outlet, createFileRoute } from '@tanstack/react-router'
import { StoreShell } from '#/components/shell/StoreShell'
import { fetchAreaId } from '#/lib/area'
import { fetchCatalog } from '#/lib/catalog-server'

export const Route = createFileRoute('/_store')({
  // Published kitchens + dishes for every storefront page (mobile loads the
  // catalog once too), plus the customer's chosen city from its cookie.
  // Children read these with useCatalog() / useArea().
  loader: async () => {
    const [catalog, areaId] = await Promise.all([fetchCatalog(), fetchAreaId()])
    return { ...catalog, areaId }
  },
  staleTime: 60_000,
  component: () => (
    <StoreShell>
      <Outlet />
    </StoreShell>
  ),
})
