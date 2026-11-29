// Ported from HomeCookVenture/src/lib/chef-menu.ts (only import paths changed). Keep in sync with mobile.
/**
 * The Add / Edit Dish form's draft shape and mappers. The chef's live menu
 * (kitchen + dishes + mutations) lives in `src/stores/chef-menu-store.ts`,
 * reached through `useChefMenu()`.
 */
import {
  activeDiscount,
  DEFAULT_OPTIONS_TITLE,
  fromPriceCents,
} from './catalog'
import type { Dish } from './catalog'
import { CATEGORIES } from './catalog-constants'
import { centsFromInput, priceInputFromCents } from './format'

/** How long a new discount runs. `keep` = the end time the dish already has. */
export type DiscountEnd = 'none' | 'today' | '3days' | '7days' | 'keep'

/** Bounds enforced by `dishes_discount_percent_range` in the database. */
export const DISCOUNT_MIN = 5
export const DISCOUNT_MAX = 90
export const DISCOUNT_PRESETS = [10, 15, 20, 25, 30, 50] as const

/** Bounds enforced by `dishes_normalize_options` in the database. */
export const MAX_OPTIONS = 10
export const OPTION_LABEL_MAX = 40
export const OPTIONS_TITLE_MAX = 30

/** One size row in the editor. */
export type OptionDraft = {
  /** React key; stable for the life of the form. */
  key: string
  /** The saved option's id; absent for a new row (the database assigns one). */
  id?: string
  label: string
  /** Raw dollar text, like `DishDraft.price`. */
  price: string
  available: boolean
}

let draftKeySeq = 0

export function newOptionDraft(): OptionDraft {
  draftKeySeq += 1
  return { key: `new-${draftKeySeq}`, label: '', price: '', available: true }
}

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
  /** Sold in sizes. While on, `options` replaces `price`. */
  hasSizes: boolean
  /** Kept while `hasSizes` is off, so toggling back doesn't lose typing. */
  options: OptionDraft[]
  /** Raw list name; blank saves as the default ("Size"). */
  optionsTitle: string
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
  hasSizes: false,
  options: [],
  optionsTitle: '',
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
    hasSizes: dish.options.length > 0,
    options: dish.options.map((o) => ({
      key: o.id,
      id: o.id,
      label: o.label,
      price: priceInputFromCents(o.price),
      available: o.available,
    })),
    optionsTitle:
      dish.optionsTitle === DEFAULT_OPTIONS_TITLE ? '' : dish.optionsTitle,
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

/**
 * Why the draft's sizes can't be saved, or null when they can (or the dish
 * has one price). Mirrors `dishes_normalize_options`.
 */
export function draftOptionsError(draft: DishDraft): string | null {
  if (!draft.hasSizes) return null
  if (draft.options.length === 0) return 'Add at least one size'
  if (draft.options.length > MAX_OPTIONS)
    return `A dish can have up to ${MAX_OPTIONS} sizes`
  if (draft.optionsTitle.trim().length > OPTIONS_TITLE_MAX) {
    return `The list name can be up to ${OPTIONS_TITLE_MAX} characters`
  }
  const seen = new Set<string>()
  for (const option of draft.options) {
    const label = option.label.trim()
    if (!label) return 'Give every size a name'
    if (label.length > OPTION_LABEL_MAX) {
      return `Size names can be up to ${OPTION_LABEL_MAX} characters`
    }
    if (seen.has(label.toLowerCase())) return `Two sizes are called “${label}”`
    seen.add(label.toLowerCase())
    if (!((centsFromInput(option.price) ?? 0) > 0))
      return `Add a price for ${label}`
  }
  return null
}

/**
 * The draft's "From" price in cents (`fromPriceCents`: cheapest size in stock,
 * else cheapest overall), or undefined when no size is priced yet.
 */
export function draftLowestOptionPrice(draft: DishDraft): number | undefined {
  return fromPriceCents(
    draft.options.flatMap((o) => {
      const price = centsFromInput(o.price)
      return price != null && price > 0
        ? [{ price, available: o.available }]
        : []
    }),
  )
}

/**
 * The `dishes` size columns the draft saves to. With sizes, `price` is the
 * cheapest one — the database pins it the same way.
 */
export function draftOptionsColumns(draft: DishDraft): {
  options: { id?: string; label: string; price: number; available: boolean }[]
  options_title: string | null
  price?: number
} {
  if (!draft.hasSizes) return { options: [], options_title: null }
  const lowest = draftLowestOptionPrice(draft)
  return {
    options: draft.options.map((o) => ({
      ...(o.id ? { id: o.id } : {}),
      label: o.label.trim(),
      price: centsFromInput(o.price) ?? 0,
      available: o.available,
    })),
    options_title: draft.optionsTitle.trim() || null,
    ...(lowest != null ? { price: lowest } : {}),
  }
}
