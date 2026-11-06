import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowLeftIcon, InfoIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { OrderStatusBadge, formatDate } from '#/components/domain'
import {
  DetailList,
  OrderItemsCard,
  StatusTimeline,
  timingLabel,
} from '#/components/OrderDetail'
import { kitchenById, myOrders } from '#/lib/mock'
import { requireSession } from '#/lib/session'

export const Route = createFileRoute('/_store/orders/$id')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: ({ params }) => {
    const order = myOrders.find((o) => o.id === params.id)
    if (!order) throw notFound()
    return order
  },
  component: OrderPage,
})

// TODO(data): live status via joinChannel; W rpc cancel_order.
function OrderPage() {
  const order = Route.useLoaderData()
  const k = kitchenById(order.kitchenId)
  const accepted = ['accepted', 'preparing', 'ready', 'completed'].includes(
    order.status,
  )
  const cancellable =
    order.status === 'requested' || order.status === 'accepted'

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to="/orders"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"
      >
        <ArrowLeftIcon size={14} /> Your orders
      </Link>
      <PageHeader
        title={
          <span className="inline-flex items-center gap-3">
            {k?.name} <OrderStatusBadge status={order.status} />
          </span>
        }
        description={`${order.code}, placed ${formatDate(order.placedAt)}`}
        actions={
          cancellable ? <Button variant="danger">Cancel order</Button> : null
        }
      />
      <div className="mb-6">
        <StatusTimeline status={order.status} />
      </div>
      {order.status === 'requested' ? (
        <p className="mb-6 flex items-start gap-2 rounded-tile bg-warning-soft px-4 py-3 text-sm text-fg">
          <InfoIcon size={16} className="mt-0.5 shrink-0 text-warning" />
          Waiting for {k?.name} to accept. You'll get the ready time
          {order.deliveryFeeMax ? ' and final delivery fee' : ''} once they do.
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <OrderItemsCard order={order} />
        <Card className="h-fit p-5">
          <h2 className="text-[15px] font-semibold text-fg">Details</h2>
          <DetailList
            rows={[
              [
                'Method',
                order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup',
              ],
              ['Timing', timingLabel(order)],
              [
                'Payment',
                order.payment === 'cash' ? 'Cash' : 'Interac e-Transfer',
              ],
              ...(order.fulfilment === 'pickup'
                ? ([
                    [
                      'Pickup address',
                      accepted
                        ? '24 Grenville St, Toronto'
                        : 'Shared once accepted',
                    ],
                  ] as Array<[string, string]>)
                : []),
              ...(order.payment === 'etransfer'
                ? ([
                    [
                      'Send e-Transfer to',
                      accepted
                        ? 'payments@mamaadaeze.ca'
                        : 'Shared once accepted',
                    ],
                  ] as Array<[string, string]>)
                : []),
            ]}
          />
        </Card>
      </div>
    </div>
  )
}
