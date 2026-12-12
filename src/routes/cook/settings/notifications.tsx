import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { Toggle } from '#/components/ui/Field'
import { NotificationPrefsCards } from '#/components/account/NotificationPrefsCards'
import {
  NOTIFICATION_GROUPS,
  NOTIFICATION_OPTIONS,
} from '#/lib/notification-prefs'
import { orderAlertsEnabled, setOrderAlerts } from '#/lib/order-alerts'
import { fetchMyNotificationPrefs } from '#/lib/profile-server'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/cook/settings/notifications')({
  loader: () => fetchMyNotificationPrefs(),
  component: Notifications,
})

/**
 * Mobile's cook notification settings: every NOTIFICATION_OPTIONS switch,
 * grouped, saved on `profiles.notification_prefs`. "New orders" also gates
 * the browser alerts below, which are local to this browser.
 */
function Notifications() {
  const prefs = Route.useLoaderData()
  const session = useSession()
  if (!prefs || !session) return null

  return (
    <div className="flex flex-col gap-4">
      <NotificationPrefsCards
        userId={session.userId}
        initial={prefs}
        groups={NOTIFICATION_GROUPS.map((group) => ({
          title: group.replace('&', 'and'),
          options: NOTIFICATION_OPTIONS.filter((o) => o.group === group),
        }))}
      />
      <BrowserAlerts allowed={prefs.newOrders} />
    </div>
  )
}

/** The per-browser chime and desktop notification (lib/order-alerts.ts). */
function BrowserAlerts({ allowed }: { allowed: boolean }) {
  const [on, setOn] = useState(false)
  useEffect(() => setOn(orderAlertsEnabled()), [])

  return (
    <Card className="divide-y divide-line">
      <h2 className="px-5 py-3 text-xs font-semibold tracking-wide text-fg-muted uppercase">
        This browser
      </h2>
      <div className="p-5">
        <Toggle
          label="Alerts while the console is open"
          description={
            allowed
              ? 'Play a chime and show a desktop notification when a new order arrives. Saved on this browser only.'
              : 'Turn on New orders above to use alerts in this browser.'
          }
          checked={allowed && on}
          onChange={async (next) => {
            if (!allowed) return
            setOn(await setOrderAlerts(next))
          }}
        />
      </div>
    </Card>
  )
}
