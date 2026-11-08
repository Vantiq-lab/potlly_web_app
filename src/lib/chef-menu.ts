// Ported from HomeCookVenture/src/lib/chef-menu.ts (only import paths changed). Keep in sync with mobile.
/**
 * The Add / Edit Dish form's draft shape and mappers. The chef's live menu
 * (kitchen + dishes + mutations) lives in `src/stores/chef-menu-store.ts`,
 * reached through `useChefMenu()`.
 */
import { activeDiscount } from './catalog'
import type { Dish } from './catalog'
import { CATEGORIES } from './catalog-constants'
import { priceInputFromCents } from './format'

/** How long a new discount runs. `keep` = the end time the dish already has. */
export type DiscountEnd = 'none' | 'today' | '3days' | '7days' | 'keep'

/** Bounds enforced by `dishes_discount_percent_range` in the database. */
export const DISCOUNT_MIN = 5
export const DISCOUNT_MAX = 90
export const DISCOUNT_PRESETS = [10, 15, 20, 25, 30, 50] as const

export type DishDraft = {
  name: string
  /** Raw dollar text, e.g. "18.50"; `centsFromInput` converts it on save. */
  price: string
  description: string
  categorySlug: string
  available: boolean
  /** Local file URI from the image picker, or an existing http(s) URL. */
  photoUri?: string
  onSale: boolean
  /** Raw percent text, e.g. "20". Only read while `onSale`. */
  discountPercent: string
  discountEnd: DiscountEnd
  /** The dish's current end time, used when `discountEnd` is `keep`. */
  discountEndsAt: string | null
}

export const EMPTY_DRAFT: DishDraft = {
  name: '',
  price: '',
  description: '',
  categorySlug: CATEGORIES[0].slug,
  available: true,
  onSale: false,
  discountPercent: '',
  discountEnd: 'none',
  discountEndsAt: null,
}

export function draftFromDish(dish: Dish): DishDraft {
  // An expired discount loads as "not on sale", so saving clears it.
  const percent = activeDiscount(dish)
  return {
    name: dish.name,
    price: priceInputFromCents(dish.price),
    description: dish.description,
    categorySlug: dish.categorySlug,
    available: dish.available,
    photoUri: dish.imageUrl,
    onSale: percent != null,
    discountPercent: percent != null ? String(percent) : '',
    discountEnd: percent != null && dish.discountEndsAt ? 'keep' : 'none',
    discountEndsAt: percent != null ? dish.discountEndsAt : null,
  }
}

/** The percent typed into the draft, or `undefined` when it isn't a whole number in range. */
export function draftDiscountPercent(draft: DishDraft): number | undefined {
  if (!/^\d{1,2}$/.test(draft.discountPercent.trim())) return undefined
  const n = Number(draft.discountPercent.trim())
  return n >= DISCOUNT_MIN && n <= DISCOUNT_MAX ? n : undefined
}

/** End of the local day, `days` days from `now` (0 = tonight). */
function endOfDay(days: number, now: Date): string {
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + days,
    23,
    59,
    59,
  )
  return end.toISOString()
}

/** ISO end time the draft's choice resolves to, or null for "no end date". */
export function draftDiscountEndsAt(
  draft: DishDraft,
  now: Date = new Date(),
): string | null {
  switch (draft.discountEnd) {
    case 'today':
      return endOfDay(0, now)
    case '3days':
      return endOfDay(2, now)
    case '7days':
      return endOfDay(6, now)
    case 'keep':
      return draft.discountEndsAt
    default:
      return null
  }
}

/** The `dishes` discount columns the draft saves to. */
export function draftDiscountColumns(draft: DishDraft): {
  discount_percent: number | null
  discount_ends_at: string | null
} {
  const percent = draft.onSale ? draftDiscountPercent(draft) : undefined
  return percent === undefined
    ? { discount_percent: null, discount_ends_at: null }
    : {
        discount_percent: percent,
        discount_ends_at: draftDiscountEndsAt(draft),
      }
}
