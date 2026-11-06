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
