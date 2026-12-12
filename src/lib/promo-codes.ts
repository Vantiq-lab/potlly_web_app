// Ported from HomeCookVenture/src/lib/promo-codes.ts (only import paths changed). Keep in sync with mobile.
/**
 * Promo codes (`20261211000001_promo_codes.sql`): a kitchen's code, like
 * "POTIGA", that takes a percentage or a fixed amount off the food in an order
 * at that kitchen. Cooks manage their own codes (`promo-codes-store`); the
 * Potlly team makes partnership codes in the admin dashboard, which a cook can
 * see but not change. Customers enter a code at checkout: `checkPromoCode`
 * previews it, `place_order` re-checks it and is the authority.
 *
 * Money is CAD cents. The discount never touches the delivery fee, and the
 * kitchen funds it (payment is off-platform, so it just collects less).
 */
import { centsFromInput, formatPrice, priceInputFromCents } from './format'
import { supabase } from './web/supabase'

export type PromoKind = 'percent' | 'amount'

/** What a customer sees after entering a code at checkout. */
export type PromoOffer = {
  code: string
  kind: PromoKind
  /** Percent (1–100) or CAD cents. */
  value: number
  /** Minimum food subtotal in cents; 0 = none. */
  minSubtotal: number
  endsAt: string | null
  label: string
}

/** A cook's code, with how often it's been used. */
export type PromoCode = PromoOffer & {
  id: string
  kitchenId: string
  startsAt: string | null
  /** Total uses across all customers; null = unlimited. */
  maxUses: number | null
  perCustomerLimit: number
  isActive: boolean
  /** `admin` = a Potlly partnership code the cook can't edit. */
  createdBy: 'kitchen' | 'admin'
  createdAt: string
  /** Orders using it that weren't declined or cancelled. */
  uses: number
  completedUses: number
  /** Cents taken off completed orders. */
  discountGiven: number
  /** On any order (even declined): it can be paused but not deleted. */
  hasOrders: boolean
}

export const PROMO_CODE_RE = /^[A-Z0-9]{4,20}$/
export const PROMO_LABEL_MAX = 80

/** "potiga " → "POTIGA". Mirrors the `promo_codes_guard` trigger. */
export function normalizePromoCode(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase()
}

/**
 * Cents a code takes off `subtotal`: percent rounds half up, never more than
 * the subtotal. Mirrors `promo_discount()` in SQL — change both together.
 */
export function promoDiscount(
  offer: Pick<PromoOffer, 'kind' | 'value'>,
  subtotal: number,
): number {
  if (subtotal <= 0) return 0
  const raw =
    offer.kind === 'percent'
      ? Math.round((subtotal * offer.value) / 100)
      : offer.value
  return Math.min(subtotal, Math.max(0, raw))
}

/** "15% off" / "$5.00 off", plus " orders of $20.00+" when there's a minimum. */
export function describePromo(
  offer: Pick<PromoOffer, 'kind' | 'value' | 'minSubtotal'>,
): string {
  const off =
    offer.kind === 'percent'
      ? `${offer.value}% off`
      : `${formatPrice(offer.value)} off`
  return offer.minSubtotal > 0
    ? `${off} food orders of ${formatPrice(offer.minSubtotal)}+`
    : `${off} food`
}

export type PromoState =
  'active' | 'paused' | 'scheduled' | 'expired' | 'used up'

export function promoState(code: PromoCode, now = new Date()): PromoState {
  if (!code.isActive) return 'paused'
  if (code.endsAt && new Date(code.endsAt) <= now) return 'expired'
  if (code.maxUses !== null && code.uses >= code.maxUses) return 'used up'
  if (code.startsAt && new Date(code.startsAt) > now) return 'scheduled'
  return 'active'
}

// --- rows ----------------------------------------------------------------

type PromoOfferRow = {
  code: string
  kind: PromoKind
  value: number
  min_subtotal: number
  ends_at: string | null
  label: string | null
}

export type PromoCodeRow = PromoOfferRow & {
  id: string
  kitchen_id: string
  starts_at: string | null
  max_uses: number | null
  per_customer_limit: number
  is_active: boolean
  created_by: 'kitchen' | 'admin'
  created_at: string
  uses: number
  completed_uses: number
  discount_given: number
  has_orders: boolean
}

export const PROMO_CODE_COLUMNS =
  'id, kitchen_id, code, kind, value, min_subtotal, starts_at, ends_at, max_uses, per_customer_limit, is_active, label, created_by, created_at, uses, completed_uses, discount_given, has_orders'

function rowToOffer(row: PromoOfferRow): PromoOffer {
  return {
    code: row.code,
    kind: row.kind,
    value: row.value,
    minSubtotal: row.min_subtotal,
    endsAt: row.ends_at,
    label: row.label ?? '',
  }
}

export function rowToPromoCode(row: PromoCodeRow): PromoCode {
  return {
    ...rowToOffer(row),
    id: row.id,
    kitchenId: row.kitchen_id,
    startsAt: row.starts_at,
    maxUses: row.max_uses,
    perCustomerLimit: row.per_customer_limit,
    isActive: row.is_active,
    createdBy: row.created_by,
    createdAt: row.created_at,
    uses: row.uses,
    completedUses: row.completed_uses,
    discountGiven: row.discount_given,
    hasOrders: row.has_orders,
  }
}

/** Checkout preview. Throws the server's reason ("That code is for …") when it can't be used. */
export async function checkPromoCode(
  kitchenId: string,
  code: string,
): Promise<PromoOffer> {
  const { data, error } = await supabase.rpc('check_promo_code', {
    p_kitchen_id: kitchenId,
    p_code: normalizePromoCode(code),
  })
  if (error) throw error
  // A code that can't be used comes back as { error } (not an exception), so
  // the server can count wrong guesses.
  const row = data as PromoOfferRow & { error?: string }
  if (row.error) throw new Error(row.error)
  return rowToOffer(row)
}

// --- the cook's editor ---------------------------------------------------

export type PromoEnd = 'keep' | 'none' | '7days' | '30days' | '90days'

export type PromoDraft = {
  code: string
  kind: PromoKind
  /** Percent digits, or dollars for a fixed amount. */
  value: string
  /** Dollars; empty = no minimum. */
  minSubtotal: string
  end: PromoEnd
  /** The code's current end time, used when `end` is `keep`. */
  endsAt: string | null
  /** Empty = unlimited. */
  maxUses: string
  perCustomerLimit: number
  label: string
  isActive: boolean
}

export const EMPTY_PROMO_DRAFT: PromoDraft = {
  code: '',
  kind: 'percent',
  value: '',
  minSubtotal: '',
  end: 'none',
  endsAt: null,
  maxUses: '',
  perCustomerLimit: 1,
  label: '',
  isActive: true,
}

export function promoToDraft(code: PromoCode): PromoDraft {
  return {
    code: code.code,
    kind: code.kind,
    value:
      code.kind === 'percent'
        ? String(code.value)
        : priceInputFromCents(code.value),
    minSubtotal:
      code.minSubtotal > 0 ? priceInputFromCents(code.minSubtotal) : '',
    end: code.endsAt ? 'keep' : 'none',
    endsAt: code.endsAt,
    maxUses: code.maxUses !== null ? String(code.maxUses) : '',
    perCustomerLimit: code.perCustomerLimit,
    label: code.label,
    isActive: code.isActive,
  }
}

/** The draft's discount in table units (percent or cents), or undefined if out of range. */
export function draftValue(draft: PromoDraft): number | undefined {
  if (draft.kind === 'percent') {
    const pct = Number(draft.value)
    return /^\d{1,3}$/.test(draft.value) && pct >= 1 && pct <= 100
      ? pct
      : undefined
  }
  const cents = centsFromInput(draft.value)
  return cents !== undefined && cents >= 100 && cents <= 100000
    ? cents
    : undefined
}

/** Why the draft can't be saved, or null. Mirrors the `promo_codes` checks. */
export function draftPromoError(draft: PromoDraft): string | null {
  if (!PROMO_CODE_RE.test(normalizePromoCode(draft.code))) {
    return 'Codes are 4–20 letters or numbers, no spaces'
  }
  if (draftValue(draft) === undefined) {
    return draft.kind === 'percent'
      ? 'Enter a discount from 1 to 100%'
      : 'Enter an amount from $1 to $1,000'
  }
  if (draft.minSubtotal.trim()) {
    const min = centsFromInput(draft.minSubtotal)
    if (min === undefined || min > 1000000) return 'Check the minimum order'
  }
  if (draft.maxUses.trim()) {
    const n = Number(draft.maxUses)
    if (!/^\d+$/.test(draft.maxUses.trim()) || n < 1 || n > 100000) {
      return 'Total uses must be between 1 and 100,000'
    }
  }
  if (draft.label.trim().length > PROMO_LABEL_MAX) {
    return `The note can be up to ${PROMO_LABEL_MAX} characters`
  }
  return null
}

function draftEndsAt(draft: PromoDraft, now = new Date()): string | null {
  const days = { '7days': 7, '30days': 30, '90days': 90 } as const
  switch (draft.end) {
    case 'keep':
      return draft.endsAt
    case 'none':
      return null
    default: {
      // The end of the last day, local time.
      const end = new Date(now)
      end.setDate(end.getDate() + days[draft.end])
      end.setHours(23, 59, 59, 0)
      return end.toISOString()
    }
  }
}

/** Table columns for an insert/update. Call only once `draftPromoError` is null. */
export function draftToRow(draft: PromoDraft) {
  return {
    code: normalizePromoCode(draft.code),
    kind: draft.kind,
    value: draftValue(draft)!,
    min_subtotal: draft.minSubtotal.trim()
      ? (centsFromInput(draft.minSubtotal) ?? 0)
      : 0,
    ends_at: draftEndsAt(draft),
    max_uses: draft.maxUses.trim() ? Number(draft.maxUses) : null,
    per_customer_limit: draft.perCustomerLimit,
    label: draft.label.trim() || null,
    is_active: draft.isActive,
  }
}

/** Postgres unique violation on `promo_codes_code_key` → a message a cook can act on. */
export function promoSaveErrorMessage(error: unknown): string | null {
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    error.code === '23505'
  ) {
    return 'That code is already taken on Potlly. Try another.'
  }
  return null
}
