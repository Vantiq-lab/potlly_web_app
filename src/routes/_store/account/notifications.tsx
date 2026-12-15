import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { NotificationPrefsCards } from '#/components/account/NotificationPrefsCards'
import { CUSTOMER_NOTIFICATION_OPTIONS } from '#/lib/notification-prefs'
import { fetchMyNotificationPrefs } from '#/lib/profile-server'
import { requireSession } from '#/lib/session'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/_store/account/notifications')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: () => fetchMyNotificationPrefs(),
  head: () => ({ meta: [{ title: 'Email and news | Potlly' }] }),
  component: Prefs,
})

/** What a customer can turn on (mobile's CUSTOMER_NOTIFICATION_OPTIONS). */
function Prefs() {
  const prefs = Route.useLoaderData()
  const session = useSession()
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Email and news"
        description="Order updates always reach you in the app. Choose whether they also come by email, and whether you get news from Potlly."
      />
      {prefs && session ? (
        <NotificationPrefsCards
          initial={prefs}
          groups={[{ options: CUSTOMER_NOTIFICATION_OPTIONS }]}
        />
      ) : null}
    </div>
  )
}
