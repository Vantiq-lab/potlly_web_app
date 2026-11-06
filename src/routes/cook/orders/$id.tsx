import { useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  CheckIcon,
  PhoneIcon,
  PrinterIcon,
  XIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { OrderStatusBadge, formatDate } from '#/components/domain'
import {
  DetailList,
  OrderItemsCard,
  StatusTimeline,
  timingLabel,
} from '#/components/OrderDetail'
import { NEXT_STATUS } from '#/components/cook/OrderBoard'
import { AcceptDialog, ReasonDialog } from '#/components/cook/OrderDialogs'
import { kitchenOrders } from '#/lib/mock'
import { toastOrder } from '#/lib/order-toast'
import type { Order } from '#/lib/mock'

export const Route = createFileRoute('/cook/orders/$id')({
  loader: ({ params }) => {
    const order = kitchenOrders.find((o) => o.id === params.id)
    if (!order) throw notFound()
    return order
  },
  component: CookOrderDetail,
})

// TODO(data): same RPCs as the board; read orders + order_items for this id.
function CookOrderDetail() {
  // Local copy so the actions visibly work before the RPCs are wired.
  const loaded: Order = Route.useLoaderData()
  const [order, setOrder] = useState<Order>(loaded)
  const [dialog, setDialog] = useState<'accept' | 'decline' | 'cancel' | null>(
    null,
  )
  const next = NEXT_STATUS[order.status]
  const close = () => setDialog(null)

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
          <span className="inline-flex items-center gap-3">
            {order.code} <OrderStatusBadge status={order.status} />
          </span>
        }
        description={`${order.customer}, placed ${formatDate(order.placedAt)}`}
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
            {next ? (
              <Button
                onClick={() => {
                  setOrder({ ...order, status: next })
                  toastOrder(order, 'moved', next)
                }}
              >
                Move to {next}
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="mb-6 print:hidden">
        <StatusTimeline status={order.status} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <OrderItemsCard order={order} />
          {order.note ? (
            <Card className="p-5">
              <h2 className="text-[15px] font-semibold text-fg">
                Customer note
              </h2>
              <p className="mt-2 text-sm text-fg-muted">{order.note}</p>
            </Card>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-fg">Customer</h2>
            <DetailList
              rows={[
                ['Name', order.customer],
                [
                  'Phone',
                  <a
                    key="p"
                    href={`tel:${order.phone}`}
                    className="inline-flex items-center gap-1 text-brand"
                  >
                    <PhoneIcon size={13} /> {order.phone}
                  </a>,
                ],
                ...(order.address
                  ? ([['Address', order.address]] as Array<[string, string]>)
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
                  order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup',
                ],
                ['Timing', timingLabel(order)],
                [
                  'Payment',
                  order.payment === 'cash' ? 'Cash' : 'Interac e-Transfer',
                ],
                ['Paid', order.paid ? 'Yes' : 'Not yet'],
              ]}
            />
            {!order.paid && order.status !== 'requested' ? (
              <Button
                variant="secondary"
                className="mt-3 w-full print:hidden"
                onClick={() => {
                  setOrder({ ...order, paid: true })
                  toastOrder(order, 'paid')
                }}
              >
                Mark as paid
              </Button>
            ) : null}
          </Card>
          {order.status !== 'completed' &&
          order.status !== 'declined' &&
          order.status !== 'cancelled' &&
          order.status !== 'requested' ? (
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

      <AcceptDialog
        order={dialog === 'accept' ? order : null}
        onClose={close}
        onConfirm={(o, { readyBy, finalFee }) => {
          setOrder({
            ...o,
            status: 'accepted',
            readyBy: readyBy ?? o.scheduledFor,
            deliveryFee: finalFee ?? o.deliveryFee,
          })
          toastOrder(o, 'accepted')
          close()
        }}
      />
      <ReasonDialog
        mode={dialog === 'cancel' ? 'cancel' : 'decline'}
        order={dialog === 'decline' || dialog === 'cancel' ? order : null}
        onClose={close}
        onConfirm={(o) => {
          setOrder({
            ...o,
            status: dialog === 'cancel' ? 'cancelled' : 'declined',
          })
          toastOrder(o, dialog === 'cancel' ? 'cancelled' : 'declined')
          close()
        }}
      />
    </div>
  )
}
