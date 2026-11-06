import { Outlet, createFileRoute } from '@tanstack/react-router'
import { CookShell } from '#/components/shell/CookShell'

// TODO(auth): beforeLoad guard that reads profiles.role (not user_metadata.role)
// and redirects non-chefs to /sign-in. RLS and the order RPCs stay the real enforcement.
export const Route = createFileRoute('/cook')({
  head: () => ({ meta: [{ title: 'Kitchen console | Potlly' }] }),
  component: () => (
    <CookShell>
      <Outlet />
    </CookShell>
  ),
})
