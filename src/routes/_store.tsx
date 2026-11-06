import { Outlet, createFileRoute } from '@tanstack/react-router'
import { StoreShell } from '#/components/shell/StoreShell'
import { fetchCatalog } from '#/lib/catalog-server'

export const Route = createFileRoute('/_store')({
  // Published kitchens + dishes for every storefront page (mobile loads the
  // catalog once too). Children read it with getRouteApi('/_store').
  loader: () => fetchCatalog(),
  staleTime: 60_000,
  component: () => (
    <StoreShell>
      <Outlet />
    </StoreShell>
  ),
})
