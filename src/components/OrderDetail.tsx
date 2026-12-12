import type { ReactNode } from 'react'
import { CheckCircleIcon, CircleIcon } from '@phosphor-icons/react'
import { Card } from './ui/Card'
import { formatDate, formatTime } from './domain'
import { cx } from '#/lib/cx'
import { formatFeeRange, formatPrice } from '#/lib/format'
import { progressSteps, quotedMax } from '#/lib/ordering'
import type { Fulfillment, Order, OrderStatus } from '#/lib/ordering'

/**
 * Progress through the order state machine, labelled per fulfillment (mobile's
 * progressSteps). Declined/cancelled orders show no timeline.
 */
export function StatusTimeline({
  status,
  fulfillment = 'delivery',
}: {
  status: OrderStatus
  fulfillment?: Fulfillment
}) {
  const steps = progressSteps(fulfillment)
  const current = steps.findIndex((s) => s.status === status)
  if (current === -1) return null
  return (
    <ol className="grid grid-cols-5 gap-2" aria-label="Order progress">
      {steps.map((s, i) => {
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
                  className="shrink-0 text-brand"
                />
              ) : (
                <CircleIcon size={13} className="shrink-0" />
              )}
              <span className="truncate">{s.label}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Itemised receipt. A requested delivery order with a fee range shows the quoted range. */
export function OrderItemsCard({ order }: { order: Order }) {
  const max = quotedMax(order)
  return (
    <Card className="p-5">
      <h2 className="text-[15px] font-semibold text-fg">Items</h2>
      <ul className="mt-3 divide-y divide-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-baseline gap-3 py-2.5 text-sm">
            <span className="w-6 text-fg-muted tabular-nums">
              {i.quantity}×
            </span>
            <span className="flex-1 text-fg">
              {i.name}
              {i.optionLabel ? (
                <span className="block text-xs text-fg-muted">
                  {i.optionLabel}
                </span>
              ) : null}
            </span>
            {/* Stored order values only: never recompute from today's dishes. */}
            {i.listPrice != null && i.listPrice * i.quantity > i.lineTotal ? (
              <span className="text-fg-muted line-through tabular-nums">
                {formatPrice(i.listPrice * i.quantity)}
              </span>
            ) : null}
            <span className="text-fg tabular-nums">
              {formatPrice(i.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
        <Row label="Subtotal" value={formatPrice(order.subtotal)} />
        {order.discount > 0 ? (
          <Row
            label={order.promoCode ? `Promo ${order.promoCode}` : 'Promo'}
            value={`-${formatPrice(order.discount)}`}
          />
        ) : null}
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
              ? `${formatPrice(order.total)} to ${formatPrice(order.subtotal - order.discount + max)}`
              : formatPrice(order.total)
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

/** "Pre-order for Nov 7, 1:00 PM", "Ready by 6:00 PM" or "As soon as possible". */
export function timingLabel(
  order: Pick<
    Order,
    'scheduledFor' | 'readyBy' | 'promisedReadyBy' | 'delayCount'
  >,
): string {
  if (order.scheduledFor)
    return `Pre-order for ${formatDate(order.scheduledFor)}, ${formatTime(order.scheduledFor)}`
  if (order.readyBy) {
    // A delay moves `readyBy`; keep the original promise visible.
    const was =
      order.delayCount > 0 && order.promisedReadyBy
        ? ` (was ${formatTime(order.promisedReadyBy)})`
        : ''
    return `Ready by ${formatTime(order.readyBy)}${was}`
  }
  return 'As soon as possible'
}
