import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArchiveIcon,
  BellRingingIcon,
  BellSlashIcon,
  KanbanIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { SegmentTabs } from '#/components/ui/Tabs'
import { Card } from '#/components/ui/Card'
import { OrderBoard } from '#/components/cook/OrderBoard'
import { OrderStatusBadge, formatDate } from '#/components/domain'
import { formatPrice } from '#/lib/format'
import { useKitchenOrders } from '#/lib/kitchen-orders'
import { orderAlertsEnabled, setOrderAlerts } from '#/lib/order-alerts'
import { fetchKitchenOrders } from '#/lib/orders-server'

export const Route = createFileRoute('/cook/orders/')({
  loader: () => fetchKitchenOrders(),
  component: CookOrders,
})

function CookOrders() {
  const data = Route.useLoaderData()
  const { orders, actions } = useKitchenOrders({
    initial: data.orders,
    kitchenId: data.kitchen?.id ?? null,
    newOrderAlerts: data.newOrderAlerts,
  })
  const [view, setView] = useState<'board' | 'archive'>('board')
  const archived = orders.filter(
    (o) => o.status === 'declined' || o.status === 'cancelled',
  )

  if (!data.kitchen) {
    return (
      <>
        <PageHeader title="Orders" />
        <p className="text-sm text-fg-muted">
          We couldn't find a kitchen for this account.
        </p>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Orders"
        description="Accept new requests, then move each order along as you cook. Payment is collected off-platform."
        actions={<AlertToggle allowed={data.newOrderAlerts} />}
      />

      <div className="mb-4 border-b border-line pb-4">
        <SegmentTabs
          label="Order views"
          value={view}
          onChange={setView}
          options={[
            { value: 'board', label: 'Board', icon: <KanbanIcon size={18} /> },
            {
              value: 'archive',
              label: 'Declined and cancelled',
              icon: <ArchiveIcon size={18} />,
              count: archived.length,
            },
          ]}
        />
      </div>

      {view === 'board' ? (
        <OrderBoard orders={orders} actions={actions} />
      ) : archived.length === 0 ? (
        <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
          No declined or cancelled orders.
        </p>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-fg-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">
                  Date
                </th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {archived.map((o) => (
                <tr key={o.id} className="hover:bg-surface-hover">
                  <td className="px-4 py-3">
                    <Link
                      to="/cook/orders/$id"
                      params={{ id: o.id }}
                      className="font-medium text-fg"
                    >
                      {o.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-fg-muted">{o.customerName}</td>
                  <td className="hidden px-4 py-3 text-fg-muted sm:table-cell">
                    {formatDate(o.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatPrice(o.total)}
                  </td>
                  <td className="px-4 py-3">
                    <OrderStatusBadge status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  )
}

/** Per-browser chime + desktop notification for new requests (lib/order-alerts.ts). */
function AlertToggle({ allowed }: { allowed: boolean }) {
  const [on, setOn] = useState(false)
  useEffect(() => setOn(orderAlertsEnabled()), [])

  if (!allowed) {
    return (
      <Link
        to="/cook/settings/notifications"
        className="text-sm font-medium text-fg-muted hover:text-fg"
      >
        New-order alerts are off in settings
      </Link>
    )
  }
  return (
    <Button
      variant="secondary"
      aria-pressed={on}
      icon={on ? <BellRingingIcon size={16} /> : <BellSlashIcon size={16} />}
      onClick={async () => setOn(await setOrderAlerts(!on))}
    >
      {on ? 'Alerts on' : 'Alert me on new orders'}
    </Button>
  )
}
