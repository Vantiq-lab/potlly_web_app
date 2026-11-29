// Ported from HomeCookVenture/src/lib/order-messages.ts (only import paths changed). Keep in sync with mobile.
import type { Order } from './ordering'

/**
 * The message thread on an order, between the customer and the kitchen. Open
 * while the order is in progress and for 24 h after it ends, then read-only.
 * A kitchen can also push the ready time back (`delay_order`), which posts a
 * `delay` message. Clients only read `order_messages`; every write is an RPC
 * (`send_order_message`, `delay_order`, `mark_order_thread_read`). Migration:
 * `20261201000001_order_messages.sql`.
 */

export type MessageRole = 'customer' | 'kitchen'

export type OrderMessage = {
  id: string
  orderId: string
  senderRole: MessageRole
  kind: 'text' | 'delay'
  body: string
  /** A delay's new ready time (ISO) and how many minutes it added. */
  delayReadyBy: string | null
  delayMinutes: number | null
  createdAt: string
  /** Optimistic: sent from this device, not yet confirmed by the server. */
  pending?: boolean
}

export type OrderMessageRow = {
  id: string
  order_id: string
  sender_role: MessageRole
  kind: 'text' | 'delay'
  body: string
  meta: { ready_by?: string; minutes?: number } | null
  created_at: string
}

export const ORDER_MESSAGE_COLUMNS =
  'id, order_id, sender_role, kind, body, meta, created_at'

export function rowToOrderMessage(row: OrderMessageRow): OrderMessage {
  return {
    id: row.id,
    orderId: row.order_id,
    senderRole: row.sender_role,
    kind: row.kind,
    body: row.body,
    delayReadyBy: row.meta?.ready_by ?? null,
    delayMinutes: row.meta?.minutes ?? null,
    createdAt: row.created_at,
  }
}

export const MAX_MESSAGE_LENGTH = 1000

/** How long after an order ends its thread stays open. Mirrors `send_order_message`. */
const OPEN_AFTER_END_MS = 24 * 60 * 60_000

/** When the order stopped being open, or null while it still is. Mirrors `order_ended_at()`. */
export function orderEndedAt(
  order: Pick<Order, 'status' | 'completedAt' | 'cancelledAt' | 'respondedAt'>,
): string | null {
  switch (order.status) {
    case 'completed':
      return order.completedAt
    case 'cancelled':
      return order.cancelledAt
    case 'declined':
      return order.respondedAt
    default:
      return null
  }
}

/** Whether a new message can still be sent on this order. */
export function canMessage(
  order: Pick<Order, 'status' | 'completedAt' | 'cancelledAt' | 'respondedAt'>,
  now: number = Date.now(),
): boolean {
  const ended = orderEndedAt(order)
  return !ended || now - Date.parse(ended) < OPEN_AFTER_END_MS
}

/** Messages from the other side newer than `readAt`. */
export function unreadCount(
  messages: OrderMessage[],
  readAt: string | undefined,
  me: MessageRole,
): number {
  const since = readAt ? Date.parse(readAt) : 0
  return messages.filter(
    (m) => m.senderRole !== me && Date.parse(m.createdAt) > since,
  ).length
}

/** One-tap replies above the composer. */
export const QUICK_REPLIES: Record<MessageRole, string[]> = {
  customer: ['On my way', 'I’m outside', 'Any update?', 'Thank you!'],
  kitchen: [
    'Out for delivery',
    'Ready at the door',
    'Running a few minutes behind',
    'Thank you!',
  ],
}

/** "Running late" choices for the kitchen, in minutes. `delay_order` accepts 5–180. */
export const DELAY_MINUTES = ['10', '15', '20', '30', '45', '60'] as const

/** Mirrors the `delay_count < 3` check in `delay_order`. */
export const MAX_DELAYS = 3

/** Statuses the kitchen can still push back. Mirrors `delay_order`. */
export function canDelay(order: Pick<Order, 'status' | 'delayCount'>): boolean {
  return (
    (order.status === 'accepted' || order.status === 'preparing') &&
    order.delayCount < MAX_DELAYS
  )
}
