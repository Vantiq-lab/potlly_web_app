import { createServerFn } from '@tanstack/react-start'
import { getSupabaseServerClient } from './supabase/server'
import {
  CUSTOM_QUOTE_COLUMNS,
  CUSTOM_REQUEST_COLUMNS,
  KITCHEN_REQUEST_COLUMNS,
  rowToCustomQuote,
  rowToCustomRequest,
  rowToKitchenRequest,
} from './custom-requests'
import type {
  CustomQuote,
  CustomQuoteRow,
  CustomRequest,
  CustomRequestRow,
  KitchenRequest,
  KitchenRequestRow,
} from './custom-requests'

/**
 * Custom request reads for route loaders. Only the definer views, never the
 * tables: `my_custom_requests` / `my_custom_quotes` for the customer and
 * `kitchen_custom_requests` (no customer details) for the cook. Mirrors
 * mobile's custom-requests-store and kitchen-requests-store. Writes are RPCs in
 * custom-requests-client.ts.
 */

const QUOTE_RANK = {
  accepted: 0,
  sent: 1,
  declined: 2,
  closed: 3,
  withdrawn: 4,
} as const

/** Best first: accepted, then sent (cheapest first), then the rest. Same as mobile's useMyCustomRequest. */
function sortQuotes(quotes: CustomQuote[]): CustomQuote[] {
  return [...quotes].sort(
    (a, b) =>
      QUOTE_RANK[a.status] - QUOTE_RANK[b.status] ||
      (a.price ?? 0) - (b.price ?? 0),
  )
}

/** The signed-in customer's requests (newest first), each with its quote count. */
export const fetchMyCustomRequests = createServerFn({ method: 'GET' }).handler(
  async (): Promise<CustomRequest[]> => {
    const { data, error } = await getSupabaseServerClient()
      .from('my_custom_requests')
      .select(CUSTOM_REQUEST_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw new Error(error.message)
    return (data as unknown as CustomRequestRow[]).map(rowToCustomRequest)
  },
)

/** One of the customer's requests with its quotes, or null when it isn't theirs. */
export const fetchMyCustomRequest = createServerFn({ method: 'GET' })
  .validator((id: string) => id)
  .handler(
    async ({
      data: id,
    }): Promise<{ request: CustomRequest; quotes: CustomQuote[] } | null> => {
      const supabase = getSupabaseServerClient()
      const [requestRes, quotesRes] = await Promise.all([
        supabase
          .from('my_custom_requests')
          .select(CUSTOM_REQUEST_COLUMNS)
          .eq('id', id)
          .maybeSingle(),
        supabase
          .from('my_custom_quotes')
          .select(CUSTOM_QUOTE_COLUMNS)
          .eq('request_id', id),
      ])
      if (requestRes.error) {
        if (requestRes.error.code === '22P02') return null
        throw new Error(requestRes.error.message)
      }
      if (quotesRes.error) throw new Error(quotesRes.error.message)
      if (!requestRes.data) return null
      return {
        request: rowToCustomRequest(requestRes.data),
        quotes: sortQuotes(
          (quotesRes.data as unknown as CustomQuoteRow[]).map(rowToCustomQuote),
        ),
      }
    },
  )

/** Requests the signed-in cook can see: sent to their kitchen, or open in a city it serves. */
export const fetchKitchenRequests = createServerFn({ method: 'GET' }).handler(
  async (): Promise<KitchenRequest[]> => {
    const { data, error } = await getSupabaseServerClient()
      .from('kitchen_custom_requests')
      .select(KITCHEN_REQUEST_COLUMNS)
      .order('event_at', { ascending: true })
      .limit(200)
    if (error) throw new Error(error.message)
    return (data as unknown as KitchenRequestRow[]).map(rowToKitchenRequest)
  },
)

/** One request as the cook sees it, or null (booked by someone else and gone, cancelled, or not theirs). */
export const fetchKitchenRequest = createServerFn({ method: 'GET' })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<KitchenRequest | null> => {
    const { data, error } = await getSupabaseServerClient()
      .from('kitchen_custom_requests')
      .select(KITCHEN_REQUEST_COLUMNS)
      .eq('id', id)
      .maybeSingle()
    if (error) {
      if (error.code === '22P02') return null
      throw new Error(error.message)
    }
    return data ? rowToKitchenRequest(data) : null
  })

/**
 * Open requests the cook hasn't opened or answered, for the sidebar badge
 * (mobile's useNewKitchenRequestCount). Returns 0 on error so a failing view
 * never takes the whole console down with the `/cook` loader.
 */
export const fetchNewKitchenRequestCount = createServerFn({
  method: 'GET',
}).handler(async (): Promise<number> => {
  const { count, error } = await getSupabaseServerClient()
    .from('kitchen_custom_requests')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'open')
    .eq('viewed', false)
    .is('quote_status', null)
  return error ? 0 : (count ?? 0)
})
