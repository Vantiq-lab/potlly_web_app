import { toast } from 'sonner'
import type { Order, OrderStatus } from './mock'

type OrderEvent = 'accepted' | 'declined' | 'cancelled' | 'paid' | 'moved'

const STAGE_LABEL: Partial<Record<OrderStatus, string>> = {
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
}

/**
 * Toast for a cook's order action, shared by the board and the order page.
 * TODO(data): call this after the RPC resolves, and toast.error on failure.
 */
export function toastOrder(
  order: Pick<Order, 'code' | 'customer'>,
  event: OrderEvent,
  next?: OrderStatus,
) {
  const id = `order-${order.code}`
  switch (event) {
    case 'accepted':
      toast.success(`${order.code} accepted`, {
        id,
        description: `${order.customer} will be notified.`,
      })
      break
    case 'declined':
      toast(`${order.code} declined`, {
        id,
        description: `${order.customer} will be notified.`,
      })
      break
    case 'cancelled':
      toast(`${order.code} cancelled`, {
        id,
        description: `${order.customer} will be notified.`,
      })
      break
    case 'paid':
      toast.success(`${order.code} marked as paid`, { id })
      break
    case 'moved':
      toast.success(
        `${order.code} moved to ${(next && STAGE_LABEL[next]) ?? next}`,
        { id },
      )
      break
  }
}
