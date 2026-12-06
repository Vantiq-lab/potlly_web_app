import { Link, createFileRoute } from '@tanstack/react-router'
import { CaretRightIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import { CustomOrderBadge } from '#/components/requests/RequestParts'
import { STATUS_META, formatDate } from '#/components/domain'
import { formatPrice } from '#/lib/format'
import { isOpenOrder, itemCount, statusLabel } from '#/lib/ordering'
import type { DishReview } from '#/lib/dish-reviews'
import type { Order } from '#/lib/ordering'
import { orderRatingProgress, canRateOrder } from '#/lib/dish-reviews'
import { fetchMyDishReviews } from '#/lib/dish-reviews-server'
import { fetchMyOrders } from '#/lib/orders-server'
import { useLiveCustomerOrders } from '#/lib/orders-client'
import { useUnreadByOrder } from '#/lib/order-messages-client'
import { requireSession } from '#/lib/session'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/_store/orders/')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: async () => {
    const [orders, mine] = await Promise.all([
      fetchMyOrders(),
      fetchMyDishReviews(),
    ])
    return { orders, mine }
  },
  component: MyOrders,
})

function MyOrders() {
  const { orders, mine } = Route.useLoaderData()
  useLiveCustomerOrders(useSession()?.userId)
  const active = orders.filter(isOpenOrder)
  const past = orders.filter((o) => !isOpenOrder(o))
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Your orders" />
      <OrderGroup
        title="Active"
        orders={active}
        mine={mine}
        empty="No orders in progress."
      />
      <OrderGroup
        title="Past"
        orders={past}
        mine={mine}
        empty="Your completed orders will show here."
      />
    </div>
  )
}

function OrderGroup({
  title,
  orders,
  mine,
  empty,
}: {
  title: string
  orders: Order[]
  mine: DishReview[]
  empty: string
}) {
  const unread = useUnreadByOrder('customer')
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[15px] font-semibold text-fg">{title}</h2>
      {orders.length ? (
        <Card className="divide-y divide-line">
          {orders.map((o) => {
            const n = itemCount(o)
            return (
              <Link
                key={o.id}
                to="/orders/$id"
                params={{ id: o.id }}
                className="flex items-center gap-4 p-4 hover:bg-surface-hover"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-fg">
                    {o.kitchenName}
                  </span>
                  <span className="block text-sm text-fg-muted">
                    {o.code}, {formatDate(o.createdAt)}, {n}{' '}
                    {n === 1 ? 'item' : 'items'}, {formatPrice(o.total)}
                  </span>
                </span>
                {canRateOrder(o) && orderRatingProgress(o, mine).rated === 0 ? (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
                    Rate
                  </span>
                ) : null}
                {unread[o.id] ? (
                  <span
                    className="rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-semibold text-on-brand tabular-nums"
                    aria-label={`${unread[o.id]} unread messages`}
                  >
                    {unread[o.id] > 9 ? '9+' : unread[o.id]}
                  </span>
                ) : null}
                {o.customRequestId ? <CustomOrderBadge /> : null}
                <Badge tone={STATUS_META[o.status].tone}>
                  {statusLabel(o)}
                </Badge>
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
