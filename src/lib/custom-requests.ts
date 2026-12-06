// Ported from HomeCookVenture/src/lib/custom-requests.ts. Changes: import paths, and
// OCCASIONS' `icon` is mobile's Ionicons name typed as a plain string (web maps
// occasions to Phosphor icons in components/requests). Keep in sync with mobile.
import { AREAS, areaLabel } from './catalog-constants'
import { formatPrice } from './format'
import { localParts, timezoneForArea, zonedTime } from './ordering-schedule'

/**
 * Custom requests: a customer asks for catering (occasion, date, guests, what
 * they'd like, budget, city) from one kitchen or as an open request to cooks
 * in their city. Cooks quote; the accepted quote becomes a normal order.
 *
 * Clients never touch the tables: reads go through `my_custom_requests` /
 * `my_custom_quotes` (customer) and `kitchen_custom_requests` (cook, never
 * shows who's asking); writes through `create_custom_request`,
 * `cancel_custom_request`, `accept_custom_quote`, `send_custom_quote`,
 * `withdraw_custom_quote`, `decline_custom_request` and
 * `mark_custom_request_viewed`. Migration: `20261206000001_custom_requests.sql`.
 */

export type Occasion =
  'christmas' | 'boxing_day' | 'new_year' | 'birthday' | 'wedding' | 'other'

export const OCCASIONS: {
  value: Occasion
  label: string
  icon: string
}[] = [
  { value: 'christmas', label: 'Christmas', icon: 'gift-outline' },
  { value: 'boxing_day', label: 'Boxing Day', icon: 'people-outline' },
  { value: 'new_year', label: 'New Year', icon: 'sparkles-outline' },
  { value: 'birthday', label: 'Birthday', icon: 'balloon-outline' },
  { value: 'wedding', label: 'Wedding', icon: 'heart-outline' },
  { value: 'other', label: 'Other gathering', icon: 'restaurant-outline' },
]

export function occasionLabel(value: string): string {
  return OCCASIONS.find((o) => o.value === value)?.label ?? 'Gathering'
}

export type RequestFulfillment = 'delivery' | 'pickup' | 'either'

export const FULFILLMENT_LABELS: Record<RequestFulfillment, string> = {
  delivery: 'Delivery',
  pickup: 'Pickup',
  either: 'Delivery or pickup',
}

/** `expired` and `closed` are computed by the views, never stored. */
export type RequestStatus =
  'open' | 'booked' | 'cancelled' | 'expired' | 'closed'

export type QuoteStatus =
  'sent' | 'accepted' | 'declined' | 'withdrawn' | 'closed'

/** Fields every request view shares. */
type RequestBase = {
  id: string
  city: string
  timezone: string
  occasion: Occasion
  eventAt: string
  guests: number
  dishes: string
  budgetMin: number | null
  budgetMax: number | null
  fulfillment: RequestFulfillment
  notes: string
  status: RequestStatus
  createdAt: string
}

/** The customer's own request (`my_custom_requests`). */
export type CustomRequest = RequestBase & {
  /** Set for a request sent to one kitchen; null for an open request. */
  kitchenId: string | null
  kitchenName: string | null
  orderId: string | null
  viewCount: number
  quoteCount: number
}

/** A request as a cook sees it (`kitchen_custom_requests`) — no customer details. */
export type KitchenRequest = RequestBase & {
  isDirect: boolean
  viewed: boolean
  quoteId: string | null
  quotePrice: number | null
  quoteFulfillment: 'delivery' | 'pickup' | null
  quoteMessage: string
  quoteStatus: QuoteStatus | null
  /** The order, once this cook's quote was accepted. */
  orderId: string | null
}

/** A quote on one of the customer's requests (`my_custom_quotes`). */
export type CustomQuote = {
  id: string
  requestId: string
  kitchenId: string
  kitchenName: string
  kitchenImageUrl: string | null
  kitchenRating: number
  kitchenRatingCount: number
  kitchenAcceptsEtransfer: boolean
  /** False while the kitchen is paused or suspended — it can't be booked then. */
  kitchenIsPublished: boolean
  price: number | null
  fulfillment: 'delivery' | 'pickup' | null
  message: string
  status: QuoteStatus
  createdAt: string
  updatedAt: string
}

type RequestBaseRow = {
  id: string
  city: string
  timezone: string
  occasion: Occasion
  event_at: string
  guests: number
  dishes: string
  budget_min: number | null
  budget_max: number | null
  fulfillment: RequestFulfillment
  notes: string | null
  status: RequestStatus
  created_at: string
}

export type CustomRequestRow = RequestBaseRow & {
  kitchen_id: string | null
  kitchen_name: string | null
  order_id: string | null
  view_count: number
  quote_count: number
}

export type KitchenRequestRow = RequestBaseRow & {
  is_direct: boolean
  viewed: boolean
  quote_id: string | null
  quote_price: number | null
  quote_fulfillment: 'delivery' | 'pickup' | null
  quote_message: string | null
  quote_status: QuoteStatus | null
  order_id: string | null
}

export type CustomQuoteRow = {
  id: string
  request_id: string
  kitchen_id: string
  kitchen_name: string
  kitchen_image_url: string | null
  kitchen_rating: number | string | null
  kitchen_rating_count: number | null
  kitchen_accepts_etransfer: boolean | null
  kitchen_is_published: boolean | null
  price: number | null
  fulfillment: 'delivery' | 'pickup' | null
  message: string | null
  status: QuoteStatus
  created_at: string
  updated_at: string
}

export const CUSTOM_REQUEST_COLUMNS =
  'id, kitchen_id, kitchen_name, city, timezone, occasion, event_at, guests, dishes, budget_min, budget_max, fulfillment, notes, status, order_id, created_at, view_count, quote_count'

export const KITCHEN_REQUEST_COLUMNS =
  'id, city, timezone, occasion, event_at, guests, dishes, budget_min, budget_max, fulfillment, notes, status, is_direct, viewed, quote_id, quote_price, quote_fulfillment, quote_message, quote_status, order_id, created_at'

export const CUSTOM_QUOTE_COLUMNS =
  'id, request_id, kitchen_id, kitchen_name, kitchen_image_url, kitchen_rating, kitchen_rating_count, kitchen_accepts_etransfer, kitchen_is_published, price, fulfillment, message, status, created_at, updated_at'

function rowToBase(row: RequestBaseRow): RequestBase {
  return {
    id: row.id,
    city: row.city,
    timezone: row.timezone,
    occasion: row.occasion,
    eventAt: row.event_at,
    guests: row.guests,
    dishes: row.dishes,
    budgetMin: row.budget_min,
    budgetMax: row.budget_max,
    fulfillment: row.fulfillment,
    notes: row.notes ?? '',
    status: row.status,
    createdAt: row.created_at,
  }
}

export function rowToCustomRequest(row: CustomRequestRow): CustomRequest {
  return {
    ...rowToBase(row),
    kitchenId: row.kitchen_id,
    kitchenName: row.kitchen_name,
    orderId: row.order_id,
    viewCount: row.view_count ?? 0,
    quoteCount: row.quote_count ?? 0,
  }
}

export function rowToKitchenRequest(row: KitchenRequestRow): KitchenRequest {
  return {
    ...rowToBase(row),
    isDirect: row.is_direct,
    viewed: row.viewed,
    quoteId: row.quote_id,
    quotePrice: row.quote_price,
    quoteFulfillment: row.quote_fulfillment,
    quoteMessage: row.quote_message ?? '',
    quoteStatus: row.quote_status,
    orderId: row.order_id,
  }
}

export function rowToCustomQuote(row: CustomQuoteRow): CustomQuote {
  return {
    id: row.id,
    requestId: row.request_id,
    kitchenId: row.kitchen_id,
    kitchenName: row.kitchen_name,
    kitchenImageUrl: row.kitchen_image_url,
    kitchenRating: Number(row.kitchen_rating ?? 0),
    kitchenRatingCount: row.kitchen_rating_count ?? 0,
    kitchenAcceptsEtransfer: row.kitchen_accepts_etransfer ?? false,
    kitchenIsPublished: row.kitchen_is_published ?? true,
    price: row.price,
    fulfillment: row.fulfillment,
    message: row.message ?? '',
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

/** "$500–$800", "Up to $800", "From $500", or null with no budget. */
export function formatBudget(
  min: number | null,
  max: number | null,
): string | null {
  if (min != null && max != null) {
    return min === max
      ? formatPrice(min)
      : `${formatPrice(min)}–${formatPrice(max)}`
  }
  if (max != null) return `Up to ${formatPrice(max)}`
  if (min != null) return `From ${formatPrice(min)}`
  return null
}

/** "Christmas · 40 guests" */
export function requestTitle(
  r: Pick<RequestBase, 'occasion' | 'guests'>,
): string {
  return `${occasionLabel(r.occasion)} · ${r.guests} ${r.guests === 1 ? 'guest' : 'guests'}`
}

/** A city's zone, from its `AREAS` province. */
export function timezoneForCity(city: string): string {
  const area = AREAS.find((a) => a.name === city)
  return area ? timezoneForArea(areaLabel(area)) : timezoneForArea('')
}

// --- the event date/time picker --------------------------------------------

/** Mirrors `create_custom_request`: at least 24 h ahead, at most 120 days. */
export const MIN_NOTICE_HOURS = 24
export const MAX_DAYS_AHEAD = 120

export type EventDay = {
  /** "2026-12-24" in the city's zone. */
  key: string
  /** "Thu, Dec 24" */
  label: string
  year: number
  month: number
  day: number
}

/** Every day from tomorrow to `MAX_DAYS_AHEAD` days out, in `timeZone`. */
export function eventDays(timeZone: string, now = new Date()): EventDay[] {
  const today = localParts(now, timeZone)
  const days: EventDay[] = []
  for (let offset = 1; offset <= MAX_DAYS_AHEAD; offset++) {
    const cal = new Date(
      Date.UTC(today.year, today.month - 1, today.day + offset),
    )
    const year = cal.getUTCFullYear()
    const month = cal.getUTCMonth() + 1
    const day = cal.getUTCDate()
    days.push({
      key: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      label: cal.toLocaleDateString('en-CA', {
        timeZone: 'UTC',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
      year,
      month,
      day,
    })
  }
  return days
}

/** When the food should be ready: 8:00 AM to 9:00 PM, every half hour (minutes after midnight). */
export const EVENT_TIMES: number[] = Array.from(
  { length: 27 },
  (_, i) => 8 * 60 + i * 30,
)

export function eventTimeLabel(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

/** The instant a day + time means in `timeZone`. */
export function eventInstant(
  day: EventDay,
  minutes: number,
  timeZone: string,
): Date {
  return zonedTime(
    { year: day.year, month: day.month, day: day.day, minutes },
    timeZone,
  )
}

/** Whether a slot clears the minimum notice. */
export function eventSlotOpen(at: Date, now = Date.now()): boolean {
  return at.getTime() >= now + MIN_NOTICE_HOURS * 3_600_000
}

// --- festive launch ----------------------------------------------------------

/** The Home banner uses holiday copy until this date, then the evergreen line. */
export const FESTIVE_UNTIL = '2027-01-07'

export function isFestiveSeason(now = Date.now()): boolean {
  return now < Date.parse(`${FESTIVE_UNTIL}T00:00:00`)
}
