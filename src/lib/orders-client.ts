import { useEffect } from 'react'
import { useRouter } from '@tanstack/react-router'
import { getSupabaseBrowserClient } from './supabase/client'
import { joinChannel } from './realtime'
import { orderRequestToPayload } from './ordering'
import type { OrderRequest } from './ordering'

/**
 * Customer order writes (browser). Every write is a security-definer RPC that
 * re-prices and enforces the state machine; errors are written for users, so
 * callers show error.message as-is. Mirrors customer-orders-store.ts.
 */
export async function placeOrder(
  request: OrderRequest,
): Promise<{ id: string; code: string }> {
  const { data, error } = await getSupabaseBrowserClient().rpc('place_order', {
    request: orderRequestToPayload(request),
  })
  if (error) throw new Error(error.message)
  return data as { id: string; code: string }
}

export async function cancelOrder(orderId: string, reason?: string) {
  const { error } = await getSupabaseBrowserClient().rpc('cancel_order', {
    order_id: orderId,
    reason: reason?.trim() || null,
  })
  if (error) throw new Error(error.message)
}

/**
 * Re-runs the current route's loaders whenever one of this customer's orders
 * changes, so pages re-read with ORDER_COLUMNS instead of trusting the payload.
 */
export function useLiveCustomerOrders(userId: string | undefined) {
  const router = useRouter()
  useEffect(() => {
    if (!userId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const release = joinChannel(`orders:customer:${userId}`, (channel) =>
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `customer_id=eq.${userId}`,
        },
        () => {
          // Coalesce bursts (insert + item writes) into one refetch.
          clearTimeout(timer)
          timer = setTimeout(() => void router.invalidate(), 300)
        },
      ),
    )
    return () => {
      clearTimeout(timer)
      release()
    }
  }, [userId, router])
}
