import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArchiveIcon,
  BellRingingIcon,
  FunnelIcon,
  KanbanIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { SegmentTabs } from '#/components/ui/Tabs'
import { Card } from '#/components/ui/Card'
import { OrderBoard } from '#/components/cook/OrderBoard'
import { OrderStatusBadge, formatDate } from '#/components/domain'
import { formatPrice } from '#/lib/format'
import { kitchenOrders, orderTotal } from '#/lib/mock'

export const Route = createFileRoute('/cook/orders/')({
  component: CookOrders,
})

function CookOrders() {
  const [view, setView] = useState<'board' | 'archive'>('board')
  const archived = kitchenOrders.filter(
    (o) => o.status === 'declined' || o.status === 'cancelled',
  )

  return (
    <>
      <PageHeader
        title="Orders"
        description="Accept new requests, then move each order along as you cook. Payment is collected off-platform."
        actions={
          <>
            {/* TODO(web): Notification.requestPermission + sound on new requests (no web push yet). */}
            <Button variant="secondary" icon={<BellRingingIcon size={16} />}>
              Alert me on new orders
            </Button>
            <Button variant="secondary" icon={<FunnelIcon size={16} />}>
              Filter
            </Button>
          </>
        }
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
        <OrderBoard initial={kitchenOrders} />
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
                  <td className="px-4 py-3 text-fg-muted">{o.customer}</td>
                  <td className="hidden px-4 py-3 text-fg-muted sm:table-cell">
                    {formatDate(o.placedAt)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatPrice(orderTotal(o))}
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
