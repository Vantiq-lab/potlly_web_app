import { createServerFn } from '@tanstack/react-start'
import { getSupabaseServerClient } from './supabase/server'
import { ORDER_COLUMNS, rowToOrder } from './ordering'
import type { Order, OrderRow } from './ordering'

/**
 * Customer order reads for route loaders (SSR + client navigation). RLS limits
 * orders to the caller's own; the customer_id filter mirrors mobile's
 * order-list slice. Writes never go through here: they're RPCs from the browser.
 */
export const fetchMyOrders = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Order[]> => {
    const supabase = getSupabaseServerClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return []
    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_COLUMNS)
      .eq('customer_id', auth.user.id)
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw new Error(error.message)
    return (data as unknown as OrderRow[]).map((r) => rowToOrder(r))
  },
)

export const fetchMyOrder = createServerFn({ method: 'GET' })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<Order | null> => {
    const { data, error } = await getSupabaseServerClient()
      .from('orders')
      .select(ORDER_COLUMNS)
      .eq('id', id)
      .maybeSingle()
    if (error) {
      if (error.code === '22P02') return null
      throw new Error(error.message)
    }
    return data ? rowToOrder(data) : null
  })

export interface KitchenOrders {
  kitchen: { id: string; name: string } | null
  orders: Order[]
  /** profiles.notification_prefs.newOrders (defaults to on, like mobile). */
  newOrderAlerts: boolean
}

/**
 * The signed-in chef's kitchen and its orders (newest first, 200 like mobile's
 * kitchen-orders-store). RLS lets the owner read their kitchen's orders.
 */
export const fetchKitchenOrders = createServerFn({ method: 'GET' }).handler(
  async (): Promise<KitchenOrders> => {
    const supabase = getSupabaseServerClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return { kitchen: null, orders: [], newOrderAlerts: false }

    const [kitchenRes, profileRes] = await Promise.all([
      supabase
        .from('kitchens')
        .select('id, name')
        .eq('owner_id', auth.user.id)
        .maybeSingle<{ id: string; name: string }>(),
      supabase
        .from('profiles')
        .select('notification_prefs')
        .eq('id', auth.user.id)
        .maybeSingle<{
          notification_prefs: {
            newOrders?: boolean
            orderContacts?: boolean
          } | null
        }>(),
    ])
    if (kitchenRes.error) throw new Error(kitchenRes.error.message)
    // Same rule as mobile's normalizeNotificationPrefs and the notify-order function:
    // fall back to the legacy orderContacts key; only an explicit false turns it off.
    const prefs = profileRes.data?.notification_prefs
    const newOrderAlerts = (prefs?.newOrders ?? prefs?.orderContacts) !== false
    if (!kitchenRes.data) return { kitchen: null, orders: [], newOrderAlerts }

    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_COLUMNS)
      .eq('kitchen_id', kitchenRes.data.id)
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) throw new Error(error.message)
    return {
      kitchen: kitchenRes.data,
      orders: (data as unknown as OrderRow[]).map((r) => rowToOrder(r)),
      newOrderAlerts,
    }
  },
)

/** Requests waiting for the signed-in chef's reply (sidebar badge). */
export const fetchRequestedCount = createServerFn({ method: 'GET' })
  .validator((kitchenId: string) => kitchenId)
  .handler(async ({ data: kitchenId }): Promise<number> => {
    const { count, error } = await getSupabaseServerClient()
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('kitchen_id', kitchenId)
      .eq('status', 'requested')
    if (error) throw new Error(error.message)
    return count ?? 0
  })

/**
 * The signed-in chef's orders placed in the last `days` days, for Analytics.
 * Pass twice the window to compare it with the one before. RLS limits orders
 * to the owner's kitchen; the kitchen filter keeps the query honest.
 */
export const fetchKitchenOrdersSince = createServerFn({ method: 'GET' })
  .validator((days: number) => Math.min(Math.max(Math.round(days), 1), 62))
  .handler(async ({ data: days }): Promise<Order[]> => {
    const supabase = getSupabaseServerClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return []
    const { data: kitchen, error: kitchenError } = await supabase
      .from('kitchens')
      .select('id')
      .eq('owner_id', auth.user.id)
      .maybeSingle<{ id: string }>()
    if (kitchenError) throw new Error(kitchenError.message)
    if (!kitchen) return []

    const since = new Date(Date.now() - days * 86_400_000).toISOString()
    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_COLUMNS)
      .eq('kitchen_id', kitchen.id)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data as unknown as OrderRow[]).map((r) => rowToOrder(r))
  })
