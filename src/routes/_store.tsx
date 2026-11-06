import { Outlet, createFileRoute } from '@tanstack/react-router'
import { StoreShell } from '#/components/shell/StoreShell'

export const Route = createFileRoute('/_store')({
  component: () => (
    <StoreShell>
      <Outlet />
    </StoreShell>
  ),
})
