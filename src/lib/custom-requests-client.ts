import { useEffect } from 'react'
import { useRouter } from '@tanstack/react-router'
import { getSupabaseBrowserClient } from './supabase/client'
import { joinChannel } from './realtime'
import type { Occasion, RequestFulfillment } from './custom-requests'

/**
 * Custom request writes (browser). Every write is a security-definer RPC that
 * validates and enforces status; errors are written for users, so callers show
 * error.message as-is. After a write, callers run `router.invalidate()` so the
 * loaders re-read the views. Mirrors mobile's custom-requests-store and
 * kitchen-requests-store.
 */

async function rpc<T = unknown>(
  name: string,
  args: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await getSupabaseBrowserClient().rpc(name, args)
  if (error) throw new Error(error.message)
  return data as T
}

// --- customer --------------------------------------------------------------

export interface NewCustomRequest {
  kitchenId: string | null
  city: string
  timezone: string
  occasion: Occasion
  eventAt: Date
  guests: number
  dishes: string
  budgetMin: number | null
  budgetMax: number | null
  fulfillment: RequestFulfillment
  notes: string
}

/** Resolves to the new request's id. */
export async function createCustomRequest(
  input: NewCustomRequest,
): Promise<string> {
  const data = await rpc<{ id: string }>('create_custom_request', {
    p: {
      kitchen_id: input.kitchenId,
      city: input.city,
      timezone: input.timezone,
      occasion: input.occasion,
      event_at: input.eventAt.toISOString(),
      guests: input.guests,
      dishes: input.dishes.trim(),
      budget_min: input.budgetMin,
      budget_max: input.budgetMax,
      fulfillment: input.fulfillment,
      notes: input.notes.trim() || null,
    },
  })
  return data.id
}

export async function cancelCustomRequest(requestId: string) {
  await rpc('cancel_custom_request', { p_request_id: requestId })
}

export interface QuoteContact {
  name: string
  /** E.164. */
  phone: string
  address: string
  paymentMethod: 'cash' | 'etransfer'
}

/** Books the quote, which inserts a normal order. Resolves to the order id. */
export async function acceptCustomQuote(
  quoteId: string,
  contact: QuoteContact,
): Promise<string> {
  const data = await rpc<{ order_id: string; code: string }>(
    'accept_custom_quote',
    {
      p_quote_id: quoteId,
      contact: {
        name: contact.name.trim(),
        phone: contact.phone,
        address: contact.address.trim() || null,
        payment_method: contact.paymentMethod,
      },
    },
  )
  return data.order_id
}

/**
 * Re-runs loaders whenever a quote on one of this customer's requests changes
 * (sent, edited, withdrawn, declined). `custom_request_quotes` is the only
 * custom-request table in the Realtime publication.
 */
export function useLiveCustomQuotes(userId: string | undefined) {
  const router = useRouter()
  useEffect(() => {
    if (!userId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const release = joinChannel(
      `custom_request_quotes:customer:${userId}`,
      (channel) =>
        channel.on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'custom_request_quotes',
            filter: `customer_id=eq.${userId}`,
          },
          () => {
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

// --- cook ------------------------------------------------------------------

export async function sendCustomQuote(
  requestId: string,
  quote: { price: number; fulfillment: 'delivery' | 'pickup'; message: string },
) {
  await rpc('send_custom_quote', {
    p_request_id: requestId,
    p_price: quote.price,
    p_fulfillment: quote.fulfillment,
    p_message: quote.message.trim() || null,
  })
}

export async function withdrawCustomQuote(requestId: string) {
  await rpc('withdraw_custom_quote', { p_request_id: requestId })
}

export async function declineCustomRequest(requestId: string, reason: string) {
  await rpc('decline_custom_request', {
    p_request_id: requestId,
    p_reason: reason.trim() || null,
  })
}

/**
 * Counts toward the customer's "seen by N cooks" and the sidebar badge. Best
 * effort: a failure never blocks the cook from reading the request.
 */
export async function markCustomRequestViewed(requestId: string) {
  const { error } = await getSupabaseBrowserClient().rpc(
    'mark_custom_request_viewed',
    { p_request_id: requestId },
  )
  if (error) console.warn('mark_custom_request_viewed failed', error.message)
}

/**
 * Open requests can't be filtered per kitchen in Realtime, so the cook side
 * re-reads when the tab comes back into view (mobile reloads on app focus).
 */
export function useReloadOnFocus() {
  const router = useRouter()
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void router.invalidate()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [router])
}

// --- both ------------------------------------------------------------------

/**
 * Flag a request (cook) or a quote (customer) for admin review. Mirrors
 * mobile's reportContent with target_type `custom_request` / `custom_quote`.
 */
export async function reportCustomContent(params: {
  targetType: 'custom_request' | 'custom_quote'
  targetId: string
  kitchenId: string | null
  snapshot: Record<string, unknown>
}) {
  const supabase = getSupabaseBrowserClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Sign in to report content')
  const { error } = await supabase.from('content_reports').insert({
    reporter_id: auth.user.id,
    target_type: params.targetType,
    target_id: params.targetId,
    kitchen_id: params.kitchenId,
    details: null,
    content_snapshot: params.snapshot,
  })
  if (error) throw new Error(error.message)
}
