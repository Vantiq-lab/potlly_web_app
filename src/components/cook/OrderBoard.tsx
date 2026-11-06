import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link } from '@tanstack/react-router'
import {
  CalendarBlankIcon,
  CheckIcon,
  ClockIcon,
  DotsThreeIcon,
  MopedIcon,
  StorefrontIcon,
  TrayIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Badge, CountPill } from '../ui/Badge'
import { Button, IconButton } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { TextField } from '../ui/Field'
import { STATUS_META, formatTime } from '../domain'
import { cx } from '#/lib/cx'
import { centsFromInput, formatFeeRange, formatPrice } from '#/lib/format'
import { orderSubtotal, orderTotal } from '#/lib/mock'
import type { Order, OrderStatus } from '#/lib/mock'

/** Board columns. Declined and cancelled live in the archive filter, not on the board. */
export const BOARD_COLUMNS: Array<{ status: OrderStatus; title: string }> = [
  { status: 'requested', title: 'Requested' },
  { status: 'accepted', title: 'Accepted' },
  { status: 'preparing', title: 'Preparing' },
  { status: 'ready', title: 'Ready' },
  { status: 'completed', title: 'Completed today' },
]

/** The only legal forward move per status (mirrors advance_order's state machine). */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  accepted: 'preparing',
  preparing: 'ready',
  ready: 'completed',
}

const ADVANCE_LABEL: Partial<Record<OrderStatus, string>> = {
  accepted: 'Start preparing',
  preparing: 'Mark ready',
  ready: 'Complete',
}

/** Read-only board for the console home. */
export function OrderBoardPreview({ orders }: { orders: Order[] }) {
  return (
    <BoardGrid>
      {BOARD_COLUMNS.slice(0, 4).map((col) => {
        const items = orders.filter((o) => o.status === col.status)
        return (
          <BoardColumn key={col.status} title={col.title} count={items.length}>
            {items.slice(0, 2).map((o) => (
              <OrderCard key={o.id} order={o} />
            ))}
            {items.length === 0 ? <EmptyColumn /> : null}
          </BoardColumn>
        )
      })}
    </BoardGrid>
  )
}

/**
 * Interactive kanban. State is local for now.
 * TODO(data): accept/decline -> rpc respond_to_order, advance -> rpc advance_order,
 * cancel -> rpc cancel_order, paid -> rpc set_order_paid; live via joinChannel.
 */
export function OrderBoard({ initial }: { initial: Order[] }) {
  const [orders, setOrders] = useState(initial)
  const [accepting, setAccepting] = useState<Order | null>(null)

  const update = (id: string, patch: Partial<Order>) =>
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, ...patch } : o)))

  const advance = (o: Order) => {
    const next = NEXT_STATUS[o.status]
    if (next) update(o.id, { status: next })
  }

  const onKey = (o: Order) => (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return
    if (o.status === 'requested' && e.key.toLowerCase() === 'a') {
      e.preventDefault()
      setAccepting(o)
    } else if (o.status === 'requested' && e.key.toLowerCase() === 'd') {
      e.preventDefault()
      update(o.id, { status: 'declined' })
    } else if (e.key === 'ArrowRight' && NEXT_STATUS[o.status]) {
      e.preventDefault()
      advance(o)
    }
  }

  return (
    <>
      <BoardGrid wide>
        {BOARD_COLUMNS.map((col) => {
          const items = orders.filter((o) => o.status === col.status)
          return (
            <BoardColumn
              key={col.status}
              title={col.title}
              count={items.length}
            >
              {items.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  onKeyDown={onKey(o)}
                  actions={
                    o.status === 'requested' ? (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<XIcon size={13} weight="bold" />}
                          onClick={() => update(o.id, { status: 'declined' })}
                        >
                          Decline
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1"
                          icon={<CheckIcon size={13} weight="bold" />}
                          onClick={() => setAccepting(o)}
                        >
                          Accept
                        </Button>
                      </>
                    ) : NEXT_STATUS[o.status] ? (
                      <>
                        {!o.paid ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => update(o.id, { paid: true })}
                          >
                            Mark paid
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="secondary"
                          className="flex-1"
                          onClick={() => advance(o)}
                        >
                          {ADVANCE_LABEL[o.status]}
                        </Button>
                      </>
                    ) : null
                  }
                />
              ))}
              {items.length === 0 ? <EmptyColumn /> : null}
            </BoardColumn>
          )
        })}
      </BoardGrid>

      <p className="mt-4 hidden text-xs text-fg-subtle md:block">
        Shortcuts on a focused card: <Kbd>A</Kbd> accept, <Kbd>D</Kbd> decline,{' '}
        <Kbd>→</Kbd> move to the next stage.
      </p>

      <AcceptDialog
        order={accepting}
        onClose={() => setAccepting(null)}
        onConfirm={(o, readyBy, finalFee) => {
          update(o.id, {
            status: 'accepted',
            readyBy,
            deliveryFee: finalFee ?? o.deliveryFee,
          })
          setAccepting(null)
        }}
      />
    </>
  )
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded border border-line px-1 py-px font-sans text-[11px] text-fg-muted">
      {children}
    </kbd>
  )
}

function BoardGrid({
  children,
  wide,
}: {
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div
        className={cx(
          'grid auto-cols-[minmax(272px,1fr)] grid-flow-col gap-3',
          wide ? 'min-w-[1400px]' : 'xl:grid-flow-row xl:grid-cols-4',
        )}
      >
        {children}
      </div>
    </div>
  )
}

function BoardColumn({
  title,
  count,
  children,
}: {
  title: string
  count: number
  children: React.ReactNode
}) {
  return (
    <section
      aria-label={`${title}, ${count} orders`}
      className="flex flex-col gap-2 rounded-card border border-line bg-surface-sunken p-2"
    >
      <header className="flex h-10 items-center gap-2 px-2">
        <TrayIcon size={18} className="text-fg-muted" />
        <h3 className="text-[15px] font-semibold text-fg">{title}</h3>
        <CountPill>{count}</CountPill>
        <IconButton label={`${title} options`} className="ml-auto">
          <DotsThreeIcon size={20} weight="bold" />
        </IconButton>
      </header>
      {children}
    </section>
  )
}

function EmptyColumn() {
  return (
    <p className="rounded-tile border border-dashed border-line px-3 py-6 text-center text-sm text-fg-subtle">
      Nothing here yet
    </p>
  )
}

/** Board tile (design: category row + badge, muted title, big amount, meta footer). */
export function OrderCard({
  order,
  actions,
  onKeyDown,
}: {
  order: Order
  actions?: React.ReactNode
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void
}) {
  const FulfilIcon =
    order.fulfilment === 'delivery' ? MopedIcon : StorefrontIcon
  const quoting = order.status === 'requested' && order.deliveryFeeMax
  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0)

  return (
    <article
      tabIndex={onKeyDown ? 0 : undefined}
      onKeyDown={onKeyDown}
      aria-label={`${order.code}, ${order.customer}`}
      className="rounded-tile border border-line bg-surface-raised p-4 transition-colors duration-200 hover:border-line-strong focus-visible:border-brand"
    >
      <div className="flex items-center gap-2">
        <FulfilIcon size={15} className="text-fg-muted" />
        <span className="text-[13px] font-medium tracking-wide text-fg-muted uppercase">
          {order.fulfilment}
        </span>
        <span className="ml-auto">
          {order.paid ? (
            <Badge tone="positive">Paid</Badge>
          ) : (
            <Badge tone={STATUS_META[order.status].tone}>
              {order.payment === 'cash' ? 'Cash' : 'e-Transfer'}
            </Badge>
          )}
        </span>
      </div>

      <Link
        to="/cook/orders/$id"
        params={{ id: order.id }}
        className="mt-4 block text-[15px] text-fg-muted hover:text-fg"
      >
        {order.customer}
      </Link>
      <p className="mt-0.5 font-display text-[22px] font-semibold tracking-tight text-fg tabular-nums">
        {quoting
          ? `${formatPrice(orderSubtotal(order) + order.deliveryFee)} to ${formatPrice(orderSubtotal(order) + order.deliveryFeeMax!)}`
          : formatPrice(orderTotal(order))}
      </p>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-[13px]">
        <span className="inline-flex items-center gap-1.5 text-fg">
          {order.scheduledFor ? (
            <>
              <CalendarBlankIcon size={14} />
              Pre-order {formatTime(order.scheduledFor)}
            </>
          ) : order.readyBy ? (
            <>
              <ClockIcon size={14} />
              Ready by {formatTime(order.readyBy)}
            </>
          ) : (
            <>
              <ClockIcon size={14} />
              Placed {formatTime(order.placedAt)}
            </>
          )}
        </span>
        <span className="text-fg-muted">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </span>
      </div>

      {actions ? <div className="mt-3 flex gap-2">{actions}</div> : null}
    </article>
  )
}

function AcceptDialog({
  order,
  onClose,
  onConfirm,
}: {
  order: Order | null
  onClose: () => void
  onConfirm: (order: Order, readyBy: string, finalFee?: number) => void
}) {
  const [readyTime, setReadyTime] = useState('18:00')
  const [fee, setFee] = useState('')
  // A ranged fee (delivery_fee_max set) needs a final fee inside the range on accept.
  const range =
    order?.deliveryFeeMax !== undefined
      ? { min: order.deliveryFee, max: order.deliveryFeeMax }
      : null
  const ranged = range !== null
  const feeCents = centsFromInput(fee)
  const feeError =
    range && fee !== ''
      ? feeCents === undefined || feeCents < range.min || feeCents > range.max
        ? `Enter an amount between ${formatFeeRange(range.min, range.max)}`
        : undefined
      : undefined
  const canConfirm = !ranged || (fee !== '' && !feeError)

  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title={order ? `Accept ${order.code}` : 'Accept order'}
      description={
        order
          ? `${order.customer} will be told when to expect it. You can still cancel later.`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Not yet
          </Button>
          <Button
            disabled={!canConfirm}
            onClick={() =>
              order &&
              onConfirm(
                order,
                `2026-11-06T${readyTime}:00`,
                ranged ? feeCents : undefined,
              )
            }
          >
            Accept order
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <TextField
          label="Ready by"
          type="time"
          value={readyTime}
          onChange={(e) => setReadyTime(e.target.value)}
        />
        {range ? (
          <TextField
            label="Final delivery fee"
            inputMode="decimal"
            placeholder={(range.min / 100).toFixed(2)}
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            error={feeError}
            hint={`The customer saw ${formatFeeRange(range.min, range.max)}. Required for a fee range.`}
          />
        ) : null}
      </div>
    </Modal>
  )
}
