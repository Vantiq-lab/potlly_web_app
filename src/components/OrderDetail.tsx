import type { ReactNode } from 'react'
import { CheckCircleIcon, CircleIcon } from '@phosphor-icons/react'
import { Card } from './ui/Card'
import { formatTime } from './domain'
import { cx } from '#/lib/cx'
import { formatFeeRange, formatPrice } from '#/lib/format'
import { orderSubtotal, orderTotal } from '#/lib/mock'
import type { Order, OrderStatus } from '#/lib/mock'

const STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'requested', label: 'Requested' },
  { status: 'accepted', label: 'Accepted' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready' },
  { status: 'completed', label: 'Completed' },
]

/** Progress through the order state machine. Declined/cancelled orders show no timeline. */
export function StatusTimeline({ status }: { status: OrderStatus }) {
  const current = STEPS.findIndex((s) => s.status === status)
  if (current === -1) return null
  return (
    <ol className="grid grid-cols-5 gap-2" aria-label="Order progress">
      {STEPS.map((s, i) => {
        const done = i <= current
        return (
          <li key={s.status} className="flex flex-col gap-2">
            <span
              className={cx(
                'h-1 rounded-full',
                done ? 'bg-brand' : 'bg-line-strong',
              )}
            />
            <span
              className={cx(
                'inline-flex items-center gap-1 text-xs',
                done ? 'font-medium text-fg' : 'text-fg-subtle',
              )}
              aria-current={i === current ? 'step' : undefined}
            >
              {done ? (
                <CheckCircleIcon
                  size={13}
                  weight="fill"
                  className="text-brand"
                />
              ) : (
                <CircleIcon size={13} />
              )}
              <span className="truncate">{s.label}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Itemised receipt. A requested order with a fee range shows the quoted range. */
export function OrderItemsCard({ order }: { order: Order }) {
  const quoting = order.status === 'requested' && order.deliveryFeeMax
  return (
    <Card className="p-5">
      <h2 className="text-[15px] font-semibold text-fg">Items</h2>
      <ul className="mt-3 divide-y divide-line">
        {order.items.map((i) => (
          <li
            key={i.dishId}
            className="flex items-baseline gap-3 py-2.5 text-sm"
          >
            <span className="w-6 text-fg-muted tabular-nums">
              {i.quantity}×
            </span>
            <span className="flex-1 text-fg">{i.name}</span>
            <span className="text-fg tabular-nums">
              {formatPrice(i.quantity * i.unitPrice)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
        <Row label="Subtotal" value={formatPrice(orderSubtotal(order))} />
        {order.fulfilment === 'delivery' ? (
          <Row
            label={quoting ? 'Delivery (cook confirms)' : 'Delivery'}
            value={
              quoting
                ? formatFeeRange(order.deliveryFee, order.deliveryFeeMax)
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
            quoting
              ? `${formatPrice(orderTotal(order))} to ${formatPrice(orderSubtotal(order) + order.deliveryFeeMax!)}`
              : formatPrice(orderTotal(order))
          }
        />
      </dl>
    </Card>
  )
}

export function DetailList({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="flex flex-col divide-y divide-line text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 py-2.5">
          <dt className="text-fg-muted">{k}</dt>
          <dd className="text-right text-fg">{v}</dd>
        </div>
      ))}
    </dl>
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

export function timingLabel(order: Order): string {
  if (order.scheduledFor)
    return `Pre-order for ${formatTime(order.scheduledFor)}`
  if (order.readyBy) return `Ready by ${formatTime(order.readyBy)}`
  return `Placed ${formatTime(order.placedAt)}, as soon as possible`
}
