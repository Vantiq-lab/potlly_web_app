import { Link, createFileRoute } from '@tanstack/react-router'
import { CaretRightIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { FoodThumb, OrderStatusBadge, formatDate } from '#/components/domain'
import { formatPrice } from '#/lib/format'
import { kitchenById, myOrders, orderTotal } from '#/lib/mock'
import type { Order } from '#/lib/mock'
import { requireSession } from '#/lib/session'

export const Route = createFileRoute('/_store/orders/')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: MyOrders,
})

const ACTIVE = new Set(['requested', 'accepted', 'preparing', 'ready'])

// TODO(auth+data): R orders + order_items for auth.uid(), live via joinChannel.
function MyOrders() {
  const active = myOrders.filter((o) => ACTIVE.has(o.status))
  const past = myOrders.filter((o) => !ACTIVE.has(o.status))
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Your orders" />
      <OrderGroup
        title="Active"
        orders={active}
        empty="No orders in progress."
      />
      <OrderGroup
        title="Past"
        orders={past}
        empty="Your completed orders will show here."
      />
    </div>
  )
}

function OrderGroup({
  title,
  orders,
  empty,
}: {
  title: string
  orders: Order[]
  empty: string
}) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[15px] font-semibold text-fg">{title}</h2>
      {orders.length ? (
        <Card className="divide-y divide-line">
          {orders.map((o) => {
            const k = kitchenById(o.kitchenId)
            return (
              <Link
                key={o.id}
                to="/orders/$id"
                params={{ id: o.id }}
                className="flex items-center gap-4 p-4 hover:bg-surface-hover"
              >
                <FoodThumb
                  label=""
                  tone={k?.tone}
                  className="size-12 shrink-0 rounded-tile"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-fg">
                    {k?.name}
                  </span>
                  <span className="block text-sm text-fg-muted">
                    {formatDate(o.placedAt)},{' '}
                    {o.items.reduce((n, i) => n + i.quantity, 0)} items,{' '}
                    {formatPrice(orderTotal(o))}
                  </span>
                </span>
                <OrderStatusBadge status={o.status} />
                <CaretRightIcon size={14} className="text-fg-subtle" />
              </Link>
            )
          })}
        </Card>
      ) : (
        <p className="rounded-card border border-dashed border-line px-4 py-8 text-center text-sm text-fg-muted">
          {empty}
        </p>
      )}
    </section>
  )
}
