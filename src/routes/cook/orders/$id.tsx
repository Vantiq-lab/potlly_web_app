import { useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  CheckIcon,
  ClockIcon,
  PhoneIcon,
  PrinterIcon,
  XIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import { CustomOrderBadge } from '#/components/requests/RequestParts'
import { STATUS_META, formatDate } from '#/components/domain'
import {
  DetailList,
  OrderItemsCard,
  StatusTimeline,
  timingLabel,
} from '#/components/OrderDetail'
import { AcceptDialog, ReasonDialog } from '#/components/cook/OrderDialogs'
import { DelayDialog } from '#/components/cook/DelayDialog'
import { OrderThread } from '#/components/OrderThread'
import { useKitchenOrders } from '#/lib/kitchen-orders'
import { canDelay } from '#/lib/order-messages'
import { nextKitchenStep, paymentLabel, statusLabel } from '#/lib/ordering'
import { fetchMyOrder } from '#/lib/orders-server'

export const Route = createFileRoute('/cook/orders/$id')({
  // RLS lets the kitchen owner read their kitchen's orders.
  loader: async ({ params }) => {
    const order = await fetchMyOrder({ data: params.id })
    if (!order) throw notFound()
    return order
  },
  component: CookOrderDetail,
})

// Mirrors HomeCookVenture/src/app/cook/orders/[id].tsx: requested -> accept or
// decline; accepted/preparing/ready -> advance, toggle paid, cancel (reason
// required); completed and unpaid -> mark paid.
function CookOrderDetail() {
  const loaded = Route.useLoaderData()
  const { orders, actions } = useKitchenOrders({
    initial: [loaded],
    kitchenId: loaded.kitchenId,
    newOrderAlerts: false,
  })
  const order = orders.find((o) => o.id === loaded.id) ?? loaded
  const [dialog, setDialog] = useState<
    'accept' | 'decline' | 'cancel' | 'delay' | null
  >(null)
  const close = () => setDialog(null)
  const next = nextKitchenStep(order)
  const inProgress =
    order.status === 'accepted' ||
    order.status === 'preparing' ||
    order.status === 'ready'

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        to="/cook/orders"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg print:hidden"
      >
        <ArrowLeftIcon size={14} /> All orders
      </Link>

      <PageHeader
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {order.code}
            <Badge tone={STATUS_META[order.status].tone}>
              {statusLabel(order)}
            </Badge>
            {order.customRequestId ? <CustomOrderBadge /> : null}
          </span>
        }
        description={`${order.customerName}, placed ${formatDate(order.createdAt)}`}
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button
              variant="secondary"
              icon={<PrinterIcon size={16} />}
              onClick={() => window.print()}
            >
              Print ticket
            </Button>
            {order.status === 'requested' ? (
              <>
                <Button
                  variant="secondary"
                  icon={<XIcon size={15} />}
                  onClick={() => setDialog('decline')}
                >
                  Decline
                </Button>
                <Button
                  icon={<CheckIcon size={15} weight="bold" />}
                  onClick={() => setDialog('accept')}
                >
                  Accept
                </Button>
              </>
            ) : null}
            {canDelay(order) ? (
              <Button
                variant="secondary"
                icon={<ClockIcon size={16} />}
                onClick={() => setDialog('delay')}
              >
                Running late
              </Button>
            ) : null}
            {next ? (
              <Button onClick={() => void actions.advance(order, next.status)}>
                {next.label}
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="mb-6 print:hidden">
        <StatusTimeline status={order.status} fulfillment={order.fulfillment} />
      </div>

      {order.status === 'cancelled' || order.status === 'declined' ? (
        <p className="mb-6 rounded-tile bg-negative-soft px-4 py-3 text-sm text-fg">
          {order.status === 'declined'
            ? `You declined this order${order.kitchenNote ? `: "${order.kitchenNote}"` : '.'}`
            : order.cancelledBy === 'customer'
              ? `The customer cancelled this order${order.cancelReason ? `: "${order.cancelReason}"` : '.'}`
              : `You cancelled this order${order.cancelReason ? `: "${order.cancelReason}"` : '.'}`}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <OrderItemsCard order={order} />
          <OrderThread order={order} role="kitchen" />
          {order.note ? (
            <Card className="p-5">
              <h2 className="text-[15px] font-semibold text-fg">
                Customer note
              </h2>
              <p className="mt-2 text-sm text-fg-muted">{order.note}</p>
            </Card>
          ) : null}
          {order.kitchenNote && order.status !== 'declined' ? (
            <Card className="p-5">
              <h2 className="text-[15px] font-semibold text-fg">
                Your note to the customer
              </h2>
              <p className="mt-2 text-sm text-fg-muted">{order.kitchenNote}</p>
            </Card>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-fg">Customer</h2>
            <DetailList
              rows={[
                ['Name', order.customerName],
                [
                  'Phone',
                  order.customerPhone ? (
                    <a
                      key="p"
                      href={`tel:${order.customerPhone}`}
                      className="inline-flex items-center gap-1 text-brand"
                    >
                      <PhoneIcon size={13} /> {order.customerPhone}
                    </a>
                  ) : (
                    // Redacted when the customer deletes their account.
                    'Not available'
                  ),
                ],
                ...(order.fulfillment === 'delivery'
                  ? ([
                      [
                        'Address',
                        [order.deliveryAddress, order.deliveryCity]
                          .filter(Boolean)
                          .join(', ') || 'Not available',
                      ],
                    ] as Array<[string, string]>)
                  : []),
              ]}
            />
          </Card>
          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-fg">
              Fulfilment and payment
            </h2>
            <DetailList
              rows={[
                [
                  'Method',
                  order.fulfillment === 'delivery' ? 'Delivery' : 'Pickup',
                ],
                ['Timing', timingLabel(order)],
                ['Payment', paymentLabel(order.paymentMethod)],
                ['Paid', order.paidAt ? 'Yes' : 'Not yet'],
              ]}
            />
            {inProgress || (order.status === 'completed' && !order.paidAt) ? (
              <Button
                variant="secondary"
                className="mt-3 w-full print:hidden"
                onClick={() => void actions.setPaid(order, !order.paidAt)}
              >
                {order.paidAt ? 'Mark as not paid' : 'Mark as paid'}
              </Button>
            ) : null}
            <p className="mt-2 text-xs text-fg-muted">
              Collect this from the customer, by cash or e-Transfer.
            </p>
          </Card>
          {inProgress ? (
            <Button
              variant="danger"
              className="print:hidden"
              onClick={() => setDialog('cancel')}
            >
              Cancel order
            </Button>
          ) : null}
        </div>
      </div>

      {dialog === 'delay' ? (
        <DelayDialog
          order={order}
          onClose={close}
          onConfirm={(o, minutes, note) => {
            close()
            void actions.delay(o, minutes, note)
          }}
        />
      ) : null}
      <AcceptDialog
        order={dialog === 'accept' ? order : null}
        onClose={close}
        onConfirm={(o, result) => {
          close()
          void actions.accept(o, result)
        }}
      />
      <ReasonDialog
        mode={dialog === 'cancel' ? 'cancel' : 'decline'}
        order={dialog === 'decline' || dialog === 'cancel' ? order : null}
        onClose={close}
        onConfirm={(o, reason) => {
          const mode = dialog
          close()
          void (mode === 'cancel'
            ? actions.cancel(o, reason)
            : actions.decline(o, reason))
        }}
      />
    </div>
  )
}
