import { useState } from 'react'
import {
  Link,
  createFileRoute,
  notFound,
  useRouter,
} from '@tanstack/react-router'
import { ArrowLeftIcon, InfoIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import { Button } from '#/components/ui/Button'
import { Modal } from '#/components/ui/Modal'
import { TextArea } from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { STATUS_META, formatDate, formatTime } from '#/components/domain'
import { DetailList, StatusTimeline } from '#/components/OrderDetail'
import { cx } from '#/lib/cx'
import { formatFeeRange, formatPrice } from '#/lib/format'
import {
  customerCanCancel,
  paymentLabel,
  quotedMax,
  statusLabel,
} from '#/lib/ordering'
import type { Order } from '#/lib/ordering'
import { cancelOrder, useLiveCustomerOrders } from '#/lib/orders-client'
import { fetchMyOrder } from '#/lib/orders-server'
import { requireSession } from '#/lib/session'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/_store/orders/$id')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: async ({ params }) => {
    const order = await fetchMyOrder({ data: params.id })
    if (!order) throw notFound()
    return order
  },
  component: OrderPage,
})

function OrderPage() {
  const order = Route.useLoaderData()
  useLiveCustomerOrders(useSession()?.userId)
  const [cancelling, setCancelling] = useState(false)
  const max = quotedMax(order)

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
          <span className="inline-flex flex-wrap items-center gap-3">
            {order.kitchenName}
            <Badge tone={STATUS_META[order.status].tone}>
              {statusLabel(order)}
            </Badge>
          </span>
        }
        description={`${order.code}, placed ${formatDate(order.createdAt)}`}
        actions={
          customerCanCancel(order) ? (
            <Button variant="danger" onClick={() => setCancelling(true)}>
              Cancel order
            </Button>
          ) : null
        }
      />
      <div className="mb-6">
        <StatusTimeline status={order.status} />
      </div>

      {order.status === 'requested' ? (
        <Notice tone="warning">
          Waiting for {order.kitchenName} to accept. You'll get a ready time
          {max !== null ? ' and the final delivery fee' : ''} once they do.
        </Notice>
      ) : null}
      {/* Each field belongs to one outcome: respond_to_order writes kitchen_note on
          decline and on accept; cancel_order writes cancel_reason + cancelled_by. */}
      {order.status === 'declined' ? (
        <Notice tone="negative">
          {order.kitchenName} couldn't take this order.
          {order.kitchenNote ? ` "${order.kitchenNote}"` : ''}
        </Notice>
      ) : order.status === 'cancelled' ? (
        <Notice tone="negative">
          {order.cancelledBy === 'kitchen'
            ? `${order.kitchenName} cancelled this order.`
            : 'You cancelled this order.'}
          {order.cancelReason ? ` "${order.cancelReason}"` : ''}
        </Notice>
      ) : order.status !== 'requested' && order.kitchenNote ? (
        <Notice tone="info">Note from the kitchen: {order.kitchenNote}</Notice>
      ) : null}

      <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <ItemsCard order={order} quotedMax={max} />
        <Card className="h-fit p-5">
          <h2 className="text-[15px] font-semibold text-fg">Details</h2>
          <DetailList
            rows={[
              [
                'Method',
                order.fulfillment === 'delivery' ? 'Delivery' : 'Pickup',
              ],
              ['Timing', timing(order)],
              ...(order.fulfillment === 'delivery'
                ? ([
                    [
                      'Deliver to',
                      [order.deliveryAddress, order.deliveryCity]
                        .filter(Boolean)
                        .join(', '),
                    ],
                  ] as Array<[string, string]>)
                : []),
              // Revealed by the kitchen on accept; render only when present.
              ...(order.pickupAddress
                ? ([['Pickup address', order.pickupAddress]] as Array<
                    [string, string]
                  >)
                : order.fulfillment === 'pickup'
                  ? ([['Pickup address', 'Shared once accepted']] as Array<
                      [string, string]
                    >)
                  : []),
              ['Payment', paymentLabel(order.paymentMethod)],
              ...(order.paymentMethod === 'etransfer'
                ? ([
                    [
                      'Send e-Transfer to',
                      order.etransferEmail || 'Shared once accepted',
                    ],
                  ] as Array<[string, string]>)
                : []),
              ['Paid', order.paidAt ? 'Yes' : 'Not yet'],
            ]}
          />
        </Card>
      </div>

      <CancelDialog
        order={order}
        open={cancelling}
        onClose={() => setCancelling(false)}
      />
    </div>
  )
}

function timing(order: Order): string {
  if (order.scheduledFor)
    return `Pre-order for ${formatDate(order.scheduledFor)}, ${formatTime(order.scheduledFor)}`
  if (order.readyBy) return `Ready by ${formatTime(order.readyBy)}`
  return 'As soon as possible'
}

function Notice({
  tone,
  children,
}: {
  tone: 'warning' | 'negative' | 'info'
  children: React.ReactNode
}) {
  return (
    <p
      className={cx(
        'mb-6 flex items-start gap-2 rounded-tile px-4 py-3 text-sm text-fg',
        tone === 'warning'
          ? 'bg-warning-soft'
          : tone === 'negative'
            ? 'bg-negative-soft'
            : 'bg-info-soft',
      )}
    >
      <InfoIcon size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

function ItemsCard({
  order,
  quotedMax: max,
}: {
  order: Order
  quotedMax: number | null
}) {
  return (
    <Card className="p-5">
      <h2 className="text-[15px] font-semibold text-fg">Items</h2>
      <ul className="mt-3 divide-y divide-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-baseline gap-3 py-2.5 text-sm">
            <span className="w-6 text-fg-muted tabular-nums">
              {i.quantity}×
            </span>
            <span className="flex-1 text-fg">{i.name}</span>
            <span className="text-fg tabular-nums">
              {formatPrice(i.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
        <Row label="Subtotal" value={formatPrice(order.subtotal)} />
        {order.fulfillment === 'delivery' ? (
          <Row
            label={max !== null ? 'Delivery (cook confirms)' : 'Delivery'}
            value={
              max !== null
                ? formatFeeRange(order.deliveryFee, max)
                : order.deliveryFee === 0
                  ? 'Free'
                  : formatPrice(order.deliveryFee)
            }
          />
        ) : null}
        <Row
          label="Total"
          strong
          value={
            max !== null
              ? `${formatPrice(order.total)} to ${formatPrice(order.subtotal + max)}`
              : formatPrice(order.total)
          }
        />
      </dl>
    </Card>
  )
}

function Row({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div
      className={cx(
        'flex justify-between',
        strong ? 'pt-1 text-base font-semibold text-fg' : 'text-fg-muted',
      )}
    >
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

/** rpc cancel_order: allowed until the kitchen starts preparing; reason optional for customers. */
function CancelDialog({
  order,
  open,
  onClose,
}: {
  order: Order
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await cancelOrder(order.id, reason)
      toast(`${order.code} cancelled`)
      onClose()
      await router.invalidate()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Cancel ${order.code}?`}
      description={`${order.kitchenName} is told straight away.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Keep order
          </Button>
          <Button variant="danger" onClick={confirm} disabled={busy}>
            {busy ? 'Cancelling...' : 'Cancel order'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <FormError message={error} />
        <TextArea
          label="Reason (optional)"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
    </Modal>
  )
}
