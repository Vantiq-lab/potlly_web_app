import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { getSupabaseBrowserClient } from './supabase/client'
import { joinChannel } from './realtime'
import { ORDER_COLUMNS, rowToOrder } from './ordering'
import type { Order, OrderRow, OrderStatus } from './ordering'
import { toastOrder } from './order-toast'
import { alertNewOrder } from './order-alerts'

/**
 * The chef's kitchen orders, kept live and acted on through RPCs. Mirrors
 * HomeCookVenture/src/stores/kitchen-orders-store.ts: the owner has no direct
 * write access to `orders`, so every action is an RPC followed by a re-read of
 * that order. Cards update optimistically and roll back if the RPC throws; the
 * server's error message (written for users) is shown as-is.
 */

/** Insert-or-replace by id, newest first. */
function upsert(list: Order[], order: Order): Order[] {
  const rest = list.filter((o) => o.id !== order.id)
  return [order, ...rest].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

async function fetchOrder(id: string): Promise<Order | null> {
  const { data, error } = await getSupabaseBrowserClient()
    .from('orders')
    .select(ORDER_COLUMNS)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? rowToOrder(data) : null
}

async function rpc(fn: string, args: Record<string, unknown>) {
  const { error } = await getSupabaseBrowserClient().rpc(fn, args)
  if (error) throw new Error(error.message)
}

export function useKitchenOrders({
  initial,
  kitchenId,
  newOrderAlerts,
}: {
  initial: Order[]
  kitchenId: string | null
  /** profiles.notification_prefs.newOrders */
  newOrderAlerts: boolean
}) {
  const [orders, setOrders] = useState(initial)
  const ordersRef = useRef(orders)
  ordersRef.current = orders

  // Loader re-runs (navigation, invalidate) hand us fresh server data.
  useEffect(() => setOrders(initial), [initial])

  const refresh = useCallback(async (id: string) => {
    const order = await fetchOrder(id)
    if (order) setOrders((list) => upsert(list, order))
    return order
  }, [])

  // joinChannel shares a channel per key and wires only the first caller's
  // handler, so give each hook instance its own key: during a route change the
  // next page can mount before the previous one releases its channel.
  const instance = useId()

  useEffect(() => {
    if (!kitchenId) return
    return joinChannel(`orders:kitchen:${kitchenId}:${instance}`, (channel) =>
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `kitchen_id=eq.${kitchenId}`,
        },
        (payload) => {
          const row = payload.new as Partial<OrderRow> | undefined
          if (!row?.id) return
          const isNew =
            payload.eventType === 'INSERT' && row.status === 'requested'
          // Re-read with ORDER_COLUMNS rather than trusting the bare payload.
          void refresh(row.id)
            .then((order) => {
              if (!isNew || !order) return
              toast(`New order ${order.code}`, {
                description: `${order.customerName} sent a request.`,
              })
              if (newOrderAlerts) {
                alertNewOrder(
                  `New order ${order.code}`,
                  `${order.customerName}, ${order.fulfillment}`,
                  `/cook/orders/${order.id}`,
                )
              }
            })
            .catch(() => {})
        },
      ),
    )
  }, [kitchenId, refresh, newOrderAlerts, instance])

  /** Optimistic patch, RPC, re-read; restore the previous card on failure. */
  const act = useCallback(
    async (
      order: Order,
      patch: Partial<Order>,
      call: () => Promise<void>,
      onDone: () => void,
    ) => {
      const previous = ordersRef.current.find((o) => o.id === order.id)
      setOrders((list) =>
        list.map((o) => (o.id === order.id ? { ...o, ...patch } : o)),
      )
      try {
        await call()
        onDone()
        await refresh(order.id).catch(() => {})
        return true
      } catch (err) {
        if (previous) setOrders((list) => upsert(list, previous))
        toast.error(err instanceof Error ? err.message : 'That did not work.', {
          id: `order-${order.code}`,
        })
        return false
      }
    },
    [refresh],
  )

  const actions = {
    accept: (
      order: Order,
      result: {
        readyBy: string | null
        finalFee: number | null
        note: string | null
      },
    ) =>
      act(
        order,
        {
          status: 'accepted',
          readyBy: result.readyBy ?? order.scheduledFor,
          promisedReadyBy: result.readyBy ?? order.scheduledFor,
          deliveryFee: result.finalFee ?? order.deliveryFee,
        },
        () =>
          rpc('respond_to_order', {
            order_id: order.id,
            accept: true,
            ready_by: result.readyBy,
            note: result.note,
            final_fee: result.finalFee,
          }),
        () => toastOrder(order, 'accepted'),
      ),
    decline: (order: Order, reason: string) =>
      act(
        order,
        { status: 'declined' },
        () =>
          rpc('respond_to_order', {
            order_id: order.id,
            accept: false,
            ready_by: null,
            note: reason.trim() || null,
          }),
        () => toastOrder(order, 'declined'),
      ),
    advance: (order: Order, next: OrderStatus) =>
      act(
        order,
        { status: next },
        () => rpc('advance_order', { order_id: order.id, next_status: next }),
        () => toastOrder(order, 'moved', next),
      ),
    /** Kitchen cancels require a reason (cancel_order rejects an empty one). */
    cancel: (order: Order, reason: string) =>
      act(
        order,
        { status: 'cancelled', cancelledBy: 'kitchen', cancelReason: reason },
        () =>
          rpc('cancel_order', { order_id: order.id, reason: reason.trim() }),
        () => toastOrder(order, 'cancelled'),
      ),
    /** Push the ready time back (accepted or preparing, up to 3 times). The server posts the delay message. */
    delay: (order: Order, minutes: number, note: string) =>
      act(
        order,
        {},
        () =>
          rpc('delay_order', {
            p_order_id: order.id,
            p_minutes: minutes,
            p_note: note.trim() || null,
          }),
        () =>
          toast(`${order.code}: customer told you're running late`, {
            id: `order-${order.code}`,
          }),
      ),
    setPaid: (order: Order, paid: boolean) =>
      act(
        order,
        { paidAt: paid ? new Date().toISOString() : null },
        () => rpc('set_order_paid', { order_id: order.id, paid }),
        () =>
          paid
            ? toastOrder(order, 'paid')
            : toast(`${order.code} marked as not paid`, {
                id: `order-${order.code}`,
              }),
      ),
  }

  return { orders, actions }
}

export type KitchenOrderActions = ReturnType<typeof useKitchenOrders>['actions']
