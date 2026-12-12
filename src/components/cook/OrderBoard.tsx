import { useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  CalendarBlankIcon,
  CheckIcon,
  ClockIcon,
  MopedIcon,
  StorefrontIcon,
  TrayIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Badge, CountPill } from '../ui/Badge'
import { CustomOrderBadge } from '../requests/RequestParts'
import { Button } from '../ui/Button'
import { STATUS_META, formatTime } from '../domain'
import { AcceptDialog, ReasonDialog } from './OrderDialogs'
import { cx } from '#/lib/cx'
import { formatPrice } from '#/lib/format'
import { useUnreadByOrder } from '#/lib/order-messages-client'
import { itemCount, nextKitchenStep, quotedMax } from '#/lib/ordering'
import type { Order, OrderStatus } from '#/lib/ordering'
import type { KitchenOrderActions } from '#/lib/kitchen-orders'

/** Board columns. Declined and cancelled live in the archive view, not on the board. */
export const BOARD_COLUMNS: Array<{ status: OrderStatus; title: string }> = [
  { status: 'requested', title: 'Requested' },
  { status: 'accepted', title: 'Accepted' },
  { status: 'preparing', title: 'Preparing' },
  { status: 'ready', title: 'Ready' },
  { status: 'completed', title: 'Completed today' },
]

function isToday(iso: string | null): boolean {
  if (!iso) return false
  return new Date(iso).toDateString() === new Date().toDateString()
}

/** Orders that belong in a board column (completed ones only for today). */
function columnOrders(orders: Order[], status: OrderStatus): Order[] {
  return orders.filter(
    (o) =>
      o.status === status && (status !== 'completed' || isToday(o.completedAt)),
  )
}

/** Read-only board for the console home. */
export function OrderBoardPreview({ orders }: { orders: Order[] }) {
  return (
    <BoardGrid>
      {BOARD_COLUMNS.slice(0, 4).map((col) => {
        const items = columnOrders(orders, col.status)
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
 * Interactive kanban. Orders and actions come from useKitchenOrders (live,
 * RPC-backed, optimistic with rollback). Only the next legal stage is offered,
 * via nextKitchenStep, which mirrors advance_order.
 */
export function OrderBoard({
  orders,
  actions,
}: {
  orders: Order[]
  actions: KitchenOrderActions
}) {
  const [accepting, setAccepting] = useState<Order | null>(null)
  const [declining, setDeclining] = useState<Order | null>(null)

  const advance = (o: Order) => {
    const next = nextKitchenStep(o)
    if (next) void actions.advance(o, next.status)
  }

  const onKey = (o: Order) => (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return
    if (o.status === 'requested' && e.key.toLowerCase() === 'a') {
      e.preventDefault()
      setAccepting(o)
    } else if (o.status === 'requested' && e.key.toLowerCase() === 'd') {
      e.preventDefault()
      setDeclining(o)
    } else if (e.key === 'ArrowRight' && nextKitchenStep(o)) {
      e.preventDefault()
      advance(o)
    }
  }

  return (
    <>
      <BoardGrid wide>
        {BOARD_COLUMNS.map((col) => {
          const items = columnOrders(orders, col.status)
          return (
            <BoardColumn
              key={col.status}
              title={col.title}
              count={items.length}
            >
              {items.map((o) => {
                const next = nextKitchenStep(o)
                return (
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
                            onClick={() => setDeclining(o)}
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
                      ) : next || !o.paidAt ? (
                        <>
                          {!o.paidAt ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              className={next ? undefined : 'flex-1'}
                              onClick={() => void actions.setPaid(o, true)}
                            >
                              Mark paid
                            </Button>
                          ) : null}
                          {next ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="flex-1"
                              onClick={() => advance(o)}
                            >
                              {next.label}
                            </Button>
                          ) : null}
                        </>
                      ) : null
                    }
                  />
                )
              })}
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
        onConfirm={(o, result) => {
          setAccepting(null)
          void actions.accept(o, result)
        }}
      />
      <ReasonDialog
        mode="decline"
        order={declining}
        onClose={() => setDeclining(null)}
        onConfirm={(o, reason) => {
          setDeclining(null)
          void actions.decline(o, reason)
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
  children: ReactNode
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
  children: ReactNode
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
  actions?: ReactNode
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void
}) {
  const FulfilIcon =
    order.fulfillment === 'delivery' ? MopedIcon : StorefrontIcon
  const max = quotedMax(order)
  const n = itemCount(order)
  const unread = useUnreadByOrder('kitchen')[order.id]

  return (
    <article
      tabIndex={onKeyDown ? 0 : undefined}
      onKeyDown={onKeyDown}
      aria-label={`${order.code}, ${order.customerName}`}
      className="rounded-tile border border-line bg-surface-raised p-4 transition-colors duration-200 hover:border-line-strong focus-visible:border-brand"
    >
      <div className="flex items-center gap-2">
        <FulfilIcon size={15} className="text-fg-muted" />
        <span className="text-[13px] font-medium tracking-wide text-fg-muted uppercase">
          {order.fulfillment}
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          {order.customRequestId ? <CustomOrderBadge /> : null}
          {order.paidAt ? (
            <Badge tone="positive">Paid</Badge>
          ) : (
            <Badge tone={STATUS_META[order.status].tone}>
              {order.paymentMethod === 'cash' ? 'Cash' : 'e-Transfer'}
            </Badge>
          )}
        </span>
      </div>

      <Link
        to="/cook/orders/$id"
        params={{ id: order.id }}
        className="mt-4 block text-[15px] text-fg-muted hover:text-fg"
      >
        {order.customerName}
        <span className="ml-1.5 text-xs text-fg-subtle">{order.code}</span>
        {unread ? (
          <span
            className="ml-2 rounded-full bg-brand px-1.5 py-0.5 align-middle text-[11px] font-semibold text-on-brand tabular-nums"
            aria-label={`${unread} unread messages`}
          >
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </Link>
      <p className="mt-0.5 font-display text-[22px] font-semibold tracking-tight text-fg tabular-nums">
        {max !== null
          ? `${formatPrice(order.total)} to ${formatPrice(order.subtotal - order.discount + max)}`
          : formatPrice(order.total)}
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
              {order.delayCount > 0 ? (
                <span className="text-warning"> (late)</span>
              ) : null}
            </>
          ) : (
            <>
              <ClockIcon size={14} />
              Placed {formatTime(order.createdAt)}
            </>
          )}
        </span>
        <span className="text-fg-muted">
          {n} {n === 1 ? 'item' : 'items'}
        </span>
      </div>

      {actions ? <div className="mt-3 flex gap-2">{actions}</div> : null}
    </article>
  )
}
