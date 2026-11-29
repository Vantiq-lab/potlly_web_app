// Ported verbatim from HomeCookVenture/src/lib/catalog.ts (only import paths changed). Keep in sync with mobile.
/**
 * Catalog domain types + pure derivation helpers.
 *
 * The data itself comes from Supabase (see `src/stores/catalog-store.ts` for the
 * customer read cache and `src/stores/chef-menu-store.ts` for a chef's own
 * menu). Everything here is pure: pass in the `dishes` / `kitchens` arrays and
 * get a derived view back. Screens reach these through the hooks in
 * `src/hooks/use-catalog.ts`.
 */
import { CATEGORIES, getCategory } from './catalog-constants'
import type { Category, SearchFilters } from './catalog-constants'
import { normalizeOperatingHours } from './operating-hours'
import type { OperatingHours } from './operating-hours'
import { DEFAULT_TIMEZONE, normalizeTimezone } from './ordering-schedule'

// --- domain types --------------------------------------------------------

export type Kitchen = {
  id: string
  ownerId: string
  name: string
  tagline: string
  about: string
  area: string
  deliveryFee: number
  /** Top of the quoted fee range; `null` when the fee is one fixed amount. */
  deliveryFeeMax: number | null
  deliveryAreas: string[]
  /** Rough delivery window, e.g. "30–45 min". */
  deliveryEta: string
  phoneE164: string
  /** Cover photo. */
  imageUrl?: string
  /** Extra photos shown as a strip on the kitchen page. */
  galleryUrls: string[]
  isPublished: boolean
  /** The days + times this kitchen takes orders. */
  operatingHours: OperatingHours
  /** At least one of delivery / pickup is always on. */
  offersDelivery: boolean
  offersPickup: boolean
  /** Public pickup hint, e.g. "Near Finch & Weston". The exact address is private. */
  pickupArea: string
  /** "Order now" — ASAP orders while the kitchen is open. */
  acceptsAsap: boolean
  /** "Pre-order" — customers book a future open day + time. */
  acceptsPreorders: boolean
  /** Has an e-Transfer email on file (mirrored from `kitchen_private` by a trigger). */
  acceptsEtransfer: boolean
  preorderMinNoticeHours: number
  preorderMaxDaysAhead: number
  /** IANA zone `operatingHours` are expressed in, e.g. "America/Toronto". */
  timezone: string
  /** Cached review aggregate from the `kitchens` row. */
  rating: number
  ratingCount: number
}

/** The kitchen fields a chef can edit from the app. Any subset can be saved. */
export type KitchenEdit = Partial<
  Pick<
    Kitchen,
    | 'name'
    | 'tagline'
    | 'about'
    | 'area'
    | 'deliveryFee'
    | 'deliveryFeeMax'
    | 'deliveryAreas'
    | 'deliveryEta'
    | 'phoneE164'
    | 'imageUrl'
    | 'galleryUrls'
    | 'isPublished'
    | 'operatingHours'
    | 'offersDelivery'
    | 'offersPickup'
    | 'pickupArea'
    | 'acceptsAsap'
    | 'acceptsPreorders'
    | 'preorderMinNoticeHours'
    | 'preorderMaxDaysAhead'
    | 'timezone'
  >
>

export type Dish = {
  id: string
  kitchenId: string
  name: string
  description: string
  /**
   * Regular price in cents. What a customer pays now is `dishPrice(dish)`.
   * For a dish with sizes it's the cheapest size's price (the database pins
   * it), so lists, search and sorting read it as the "from" price.
   */
  price: number
  imageUrl?: string
  categorySlug: string
  /** Orderable today. `false` = sold out / paused. */
  available: boolean
  /** Percent off `price` (5–90), or null for no discount. */
  discountPercent: number | null
  /** ISO time the discount stops applying; null = no end. */
  discountEndsAt: string | null
  /**
   * The dish's own rating (`dish_ratings`): the average of each customer's
   * latest dish review. 0 / 0 until someone rates it.
   */
  rating: number
  ratingCount: number
  /** Sizes, each with its own full price; empty for a one-price dish. */
  options: DishOption[]
  /** What the size list is called ("Size", "Portion"). */
  optionsTitle: string
}

/**
 * One size of a dish (`dishes.options`). `id` is a stable uuid kept across
 * edits, so carts still match after the cook renames or reprices.
 */
export type DishOption = {
  id: string
  label: string
  /** Regular price in cents; a dish discount applies on top (`optionPrice`). */
  price: number
  available: boolean
}

export const DEFAULT_OPTIONS_TITLE = 'Size'

export type Review = {
  id: string
  kitchenId: string
  /** 1–5 */
  rating: number
  comment: string
  /** ISO timestamp — render with `relativeTimeSince`. */
  createdAt: string
  orderedHere: boolean
  /** True when the signed-in user wrote it (`is_mine` on `kitchen_reviews`). */
  isMine: boolean
  /** The kitchen owner's public reply. Empty when there is none. */
  reply: string
  repliedAt: string | null
}

// --- row mappers (snake_case Supabase rows -> camelCase domain) ----------

export type KitchenRow = {
  id: string
  owner_id: string
  name: string
  tagline: string | null
  about: string | null
  area: string | null
  delivery_fee: number | null
  delivery_fee_max: number | null
  delivery_areas: string[] | null
  delivery_eta: string | null
  phone_e164: string | null
  image_url: string | null
  gallery_urls: string[] | null
  is_published: boolean
  operating_hours: Record<string, unknown> | null
  offers_delivery: boolean | null
  offers_pickup: boolean | null
  pickup_area: string | null
  accepts_asap: boolean | null
  accepts_preorders: boolean | null
  accepts_etransfer: boolean | null
  preorder_min_notice_hours: number | null
  preorder_max_days_ahead: number | null
  timezone: string | null
  rating: number | string | null
  rating_count: number | null
}

/** Every `kitchens` column `rowToKitchen` reads — shared by the catalog and chef stores. */
export const KITCHEN_COLUMNS =
  'id, owner_id, name, tagline, about, area, delivery_fee, delivery_fee_max, delivery_areas, delivery_eta, phone_e164, image_url, gallery_urls, is_published, operating_hours, offers_delivery, offers_pickup, pickup_area, accepts_asap, accepts_preorders, accepts_etransfer, preorder_min_notice_hours, preorder_max_days_ahead, timezone, rating, rating_count'

export type DishRow = {
  id: string
  kitchen_id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  category_slug: string | null
  is_available: boolean
  discount_percent: number | null
  discount_ends_at: string | null
  options?: unknown
  options_title?: string | null
  /** Embedded one-to-one; PostgREST may return it as an object, a 1-item array, or null. */
  dish_ratings?: DishRatingRow | DishRatingRow[] | null
}

type DishRatingRow = {
  rating: number | string | null
  rating_count: number | null
}

/** Every `dishes` column `rowToDish` reads — shared by the catalog and chef stores. */
export const DISH_COLUMNS =
  'id, kitchen_id, name, description, price, image_url, category_slug, is_available, discount_percent, discount_ends_at, options, options_title, dish_ratings(rating, rating_count)'

export function rowToKitchen(row: KitchenRow): Kitchen {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    tagline: row.tagline ?? '',
    about: row.about ?? '',
    area: row.area ?? '',
    deliveryFee: row.delivery_fee ?? 0,
    deliveryFeeMax: row.delivery_fee_max ?? null,
    deliveryAreas: row.delivery_areas ?? [],
    deliveryEta: row.delivery_eta ?? '',
    phoneE164: row.phone_e164 ?? '',
    imageUrl: row.image_url ?? undefined,
    galleryUrls: row.gallery_urls ?? [],
    isPublished: row.is_published,
    operatingHours: normalizeOperatingHours(row.operating_hours),
    // `?? true` / `?? false` mirror the column defaults, so a row read before
    // the orders migration behaves like a fresh kitchen.
    offersDelivery: row.offers_delivery ?? true,
    offersPickup: row.offers_pickup ?? false,
    pickupArea: row.pickup_area ?? '',
    acceptsAsap: row.accepts_asap ?? true,
    acceptsPreorders: row.accepts_preorders ?? false,
    acceptsEtransfer: row.accepts_etransfer ?? false,
    preorderMinNoticeHours: row.preorder_min_notice_hours ?? 24,
    preorderMaxDaysAhead: row.preorder_max_days_ahead ?? 7,
    timezone: normalizeTimezone(row.timezone ?? DEFAULT_TIMEZONE),
    rating: Number(row.rating ?? 0),
    ratingCount: row.rating_count ?? 0,
  }
}

/** "Delivery & pickup", "Delivery only", "Pickup only". */
export function fulfillmentSummary(
  kitchen: Pick<Kitchen, 'offersDelivery' | 'offersPickup'>,
): string {
  if (kitchen.offersDelivery && kitchen.offersPickup) return 'Delivery & pickup'
  return kitchen.offersPickup ? 'Pickup only' : 'Delivery only'
}

/** "Order now or pre-order up to 7 days ahead", "Pre-orders only · 24h notice", … */
export function timingSummary(
  kitchen: Pick<
    Kitchen,
    | 'acceptsAsap'
    | 'acceptsPreorders'
    | 'preorderMinNoticeHours'
    | 'preorderMaxDaysAhead'
  >,
): string {
  const notice =
    kitchen.preorderMinNoticeHours > 0
      ? ` · ${kitchen.preorderMinNoticeHours}h notice`
      : ''
  if (kitchen.acceptsAsap && kitchen.acceptsPreorders) {
    return `Order now, or pre-order up to ${kitchen.preorderMaxDaysAhead} days ahead${notice}`
  }
  if (kitchen.acceptsPreorders) {
    return `Pre-orders only, up to ${kitchen.preorderMaxDaysAhead} days ahead${notice}`
  }
  return 'Order now, during opening hours'
}

export function rowToDish(row: DishRow): Dish {
  const ratings = Array.isArray(row.dish_ratings)
    ? row.dish_ratings[0]
    : row.dish_ratings
  return {
    id: row.id,
    kitchenId: row.kitchen_id,
    name: row.name,
    description: row.description ?? '',
    price: row.price,
    imageUrl: row.image_url ?? undefined,
    categorySlug: row.category_slug ?? CATEGORIES[0].slug,
    available: row.is_available,
    discountPercent: row.discount_percent ?? null,
    discountEndsAt: row.discount_ends_at ?? null,
    rating: Number(ratings?.rating ?? 0),
    ratingCount: ratings?.rating_count ?? 0,
    options: parseOptions(row.options),
    optionsTitle: row.options_title?.trim() || DEFAULT_OPTIONS_TITLE,
  }
}

/** `dishes.options` is normalised by a trigger; this only guards the shape. */
function parseOptions(raw: unknown): DishOption[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((o): DishOption[] => {
    if (!o || typeof o !== 'object') return []
    const { id, label, price, available } = o as Record<string, unknown>
    if (
      typeof id !== 'string' ||
      typeof label !== 'string' ||
      typeof price !== 'number'
    ) {
      return []
    }
    return [{ id, label, price, available: available !== false }]
  })
}

// --- discounts ------------------------------------------------------------

type Discountable = Pick<Dish, 'price' | 'discountPercent' | 'discountEndsAt'>

/** The discount percent in force at `now`, or null. */
export function activeDiscount(
  dish: Discountable,
  now: number = Date.now(),
): number | null {
  if (dish.discountPercent == null) return null
  if (dish.discountEndsAt && Date.parse(dish.discountEndsAt) <= now) return null
  return dish.discountPercent
}

/**
 * What a customer pays for one of this dish at `now`, in cents. Mirrors
 * `public.dish_price_now()` (rounds half up to the cent) — change both together.
 * The server re-prices every order, so this is display only.
 */
export function dishPrice(
  dish: Discountable,
  now: number = Date.now(),
): number {
  const percent = activeDiscount(dish, now)
  return percent == null
    ? dish.price
    : Math.round((dish.price * (100 - percent)) / 100)
}

// --- sizes ----------------------------------------------------------------

export function hasOptions(dish: Pick<Dish, 'options'>): boolean {
  return dish.options.length > 0
}

/**
 * What a customer pays for one of this size at `now`: the dish's discount
 * applied to the size's price, as `place_order()` does.
 */
export function optionPrice(
  dish: Discountable,
  option: Pick<DishOption, 'price'>,
  now: number = Date.now(),
): number {
  return dishPrice({ ...dish, price: option.price }, now)
}

export function findOption(
  dish: Pick<Dish, 'options'>,
  optionId: string | null | undefined,
) {
  return optionId ? dish.options.find((o) => o.id === optionId) : undefined
}

/**
 * The sizes a "From" price is quoted over: the ones in stock, or every size
 * when all are sold out.
 */
export function quotedOptions<
  T extends Pick<DishOption, 'price' | 'available'>,
>(options: T[]): T[] {
  const open = options.filter((o) => o.available)
  return open.length ? open : options
}

/**
 * The "From" price of a size list: the cheapest size in stock, or the
 * cheapest overall when all are sold out. Mirrors `dishes_normalize_options`,
 * which pins `dishes.price` to it. Change both together.
 */
export function fromPriceCents(
  options: Pick<DishOption, 'price' | 'available'>[],
): number | undefined {
  const prices = quotedOptions(options).map((o) => o.price)
  return prices.length ? Math.min(...prices) : undefined
}

/** The sizes a customer can pick right now. */
export function availableOptions(dish: Pick<Dish, 'options'>): DishOption[] {
  return dish.options.filter((o) => o.available)
}

/** A row of the `kitchen_reviews` view — the anonymised read side of `reviews`. */
export type ReviewRow = {
  id: string
  kitchen_id: string
  rating: number
  comment: string | null
  ordered_here: boolean
  created_at: string
  is_mine: boolean
  reply: string | null
  replied_at: string | null
}

/** Column list for `kitchen_reviews`, shared by the customer and chef stores. */
export const REVIEW_COLUMNS =
  'id, kitchen_id, rating, comment, ordered_here, created_at, is_mine, reply, replied_at'

export function rowToReview(row: ReviewRow): Review {
  return {
    id: row.id,
    kitchenId: row.kitchen_id,
    rating: row.rating,
    comment: row.comment ?? '',
    createdAt: row.created_at,
    orderedHere: row.ordered_here,
    isMine: row.is_mine,
    reply: row.reply ?? '',
    repliedAt: row.replied_at,
  }
}

// --- lookups ------------------------------------------------------------

/** Orderable now: the cook's switch is on and, for a sized dish, a size is left. */
export function isDishAvailable(dish: Dish): boolean {
  if (dish.available === false) return false
  return !hasOptions(dish) || dish.options.some((o) => o.available)
}

export function getKitchen(
  kitchens: Kitchen[],
  id: string | undefined,
): Kitchen | undefined {
  return kitchens.find((k) => k.id === id)
}

export function getDish(
  dishes: Dish[],
  kitchenId: string | undefined,
  dishId: string | undefined,
): Dish | undefined {
  return dishes.find(
    (d) => d.id === dishId && (!kitchenId || d.kitchenId === kitchenId),
  )
}

export function getDishesByKitchen(
  dishes: Dish[],
  kitchenId: string | undefined,
): Dish[] {
  return dishes.filter((d) => d.kitchenId === kitchenId)
}

/** A kitchen's dishes grouped by category, in `CATEGORIES` order, skipping empty groups. */
export function getKitchenMenu(
  dishes: Dish[],
  kitchenId: string | undefined,
): { category: Category; dishes: Dish[] }[] {
  const own = getDishesByKitchen(dishes, kitchenId)
  return CATEGORIES.map((category) => ({
    category,
    dishes: own.filter((d) => d.categorySlug === category.slug),
  })).filter((group) => group.dishes.length > 0)
}

export function getDishesByCategory(
  dishes: Dish[],
  slug: string | undefined,
): Dish[] {
  return dishes.filter((d) => d.categorySlug === slug)
}

// --- collections (home sections + their "See all" pages) ----------------

export type CollectionSlug = 'deals' | 'near-you' | 'popular' | 'top-rated'

type KitchenIndex = Map<string, Kitchen>

function indexKitchens(kitchens: Kitchen[]): KitchenIndex {
  return new Map(kitchens.map((k) => [k.id, k]))
}

function nearYouDishes(
  dishes: Dish[],
  kitchens: Kitchen[],
  areaName?: string,
): Dish[] {
  const index = indexKitchens(kitchens)
  const inArea = (kitchenId: string) => {
    const k = index.get(kitchenId)
    return areaName && k
      ? k.area.toLowerCase().startsWith(areaName.toLowerCase())
      : false
  }
  return [...dishes].sort((a, b) => {
    const areaDelta = Number(inArea(b.kitchenId)) - Number(inArea(a.kitchenId))
    if (areaDelta !== 0) return areaDelta
    return (
      (index.get(b.kitchenId)?.rating ?? 0) -
      (index.get(a.kitchenId)?.rating ?? 0)
    )
  })
}

function popularDishes(dishes: Dish[], kitchens: Kitchen[]): Dish[] {
  const index = indexKitchens(kitchens)
  return [...dishes].sort(
    (a, b) =>
      (index.get(b.kitchenId)?.ratingCount ?? 0) -
        (index.get(a.kitchenId)?.ratingCount ?? 0) ||
      (index.get(b.kitchenId)?.rating ?? 0) -
        (index.get(a.kitchenId)?.rating ?? 0),
  )
}

function topRatedDishes(dishes: Dish[], kitchens: Kitchen[]): Dish[] {
  const index = indexKitchens(kitchens)
  return [...dishes].sort(
    (a, b) =>
      (index.get(b.kitchenId)?.rating ?? 0) -
        (index.get(a.kitchenId)?.rating ?? 0) ||
      (index.get(b.kitchenId)?.ratingCount ?? 0) -
        (index.get(a.kitchenId)?.ratingCount ?? 0),
  )
}

/** Dishes on sale right now, biggest discount first, then highest-rated kitchen. */
function dealDishes(dishes: Dish[], kitchens: Kitchen[]): Dish[] {
  const index = indexKitchens(kitchens)
  const now = Date.now()
  return dishes
    .filter((d) => d.available && activeDiscount(d, now) != null)
    .sort(
      (a, b) =>
        (activeDiscount(b, now) ?? 0) - (activeDiscount(a, now) ?? 0) ||
        (index.get(b.kitchenId)?.rating ?? 0) -
          (index.get(a.kitchenId)?.rating ?? 0),
    )
}

export type Collection = {
  slug: CollectionSlug
  title: string
  subtitle: string
  dishes: Dish[]
}

const COLLECTION_META: Record<
  CollectionSlug,
  {
    title: string
    subtitle: string
    build: (dishes: Dish[], kitchens: Kitchen[], areaName?: string) => Dish[]
  }
> = {
  deals: {
    title: 'Deals',
    subtitle: 'Dishes on sale right now',
    build: (dishes, kitchens) => dealDishes(dishes, kitchens),
  },
  'near-you': {
    title: 'Near you',
    subtitle: 'Kitchens that deliver to your area',
    build: nearYouDishes,
  },
  popular: {
    title: 'Popular right now',
    subtitle: 'Most reviewed kitchens on Potlly',
    build: (dishes, kitchens) => popularDishes(dishes, kitchens),
  },
  'top-rated': {
    title: 'Top rated',
    subtitle: 'Highest anonymous review scores',
    build: (dishes, kitchens) => topRatedDishes(dishes, kitchens),
  },
}

export function getCollection(
  dishes: Dish[],
  kitchens: Kitchen[],
  slug: string | undefined,
  areaName?: string,
): Collection | undefined {
  if (!slug || !(slug in COLLECTION_META)) return undefined
  const meta = COLLECTION_META[slug as CollectionSlug]
  return {
    slug: slug as CollectionSlug,
    title: meta.title,
    subtitle: meta.subtitle,
    dishes: meta.build(dishes, kitchens, areaName),
  }
}

export type DishSection = {
  key: CollectionSlug
  title: string
  subtitle?: string
  seeAllHref: string
  dishes: Dish[]
}

export function getHomeSections(
  dishes: Dish[],
  kitchens: Kitchen[],
  areaName?: string,
): DishSection[] {
  return (
    (Object.keys(COLLECTION_META) as CollectionSlug[])
      .map((slug) => ({
        key: slug,
        title: COLLECTION_META[slug].title,
        subtitle: COLLECTION_META[slug].subtitle,
        seeAllHref: `/browse/${slug}`,
        dishes: COLLECTION_META[slug]
          .build(dishes, kitchens, areaName)
          .slice(0, 6),
      }))
      // Deals only shows up while something is on sale.
      .filter((section) => section.key !== 'deals' || section.dishes.length > 0)
  )
}

// --- search -----------------------------------------------------------

/** Free-text dish search across dish, kitchen and category text, plus filters + sort. */
export function searchDishes(
  dishes: Dish[],
  kitchens: Kitchen[],
  query: string,
  filters: SearchFilters = {},
): Dish[] {
  const index = indexKitchens(kitchens)
  const q = query.trim().toLowerCase()
  const kitchenRating = (id: string) => index.get(id)?.rating ?? 0
  const kitchenRatingCount = (id: string) => index.get(id)?.ratingCount ?? 0

  let results = dishes.filter((dish) => {
    if (filters.category && dish.categorySlug !== filters.category) return false
    if (filters.maxPrice && dishPrice(dish) > filters.maxPrice) return false
    if (filters.minRating && kitchenRating(dish.kitchenId) < filters.minRating)
      return false
    if (!q) return true

    const kitchen = index.get(dish.kitchenId)
    const category = getCategory(dish.categorySlug)
    const haystack = [
      dish.name,
      dish.description,
      kitchen?.name ?? '',
      kitchen?.area ?? '',
      category?.label ?? '',
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })

  switch (filters.sort) {
    case 'price-asc':
      results = [...results].sort((a, b) => dishPrice(a) - dishPrice(b))
      break
    case 'price-desc':
      results = [...results].sort((a, b) => dishPrice(b) - dishPrice(a))
      break
    case 'rating':
      results = [...results].sort(
        (a, b) =>
          kitchenRating(b.kitchenId) - kitchenRating(a.kitchenId) ||
          kitchenRatingCount(b.kitchenId) - kitchenRatingCount(a.kitchenId),
      )
      break
    default:
      if (q) {
        results = [...results].sort((a, b) => {
          const aName = a.name.toLowerCase().includes(q) ? 0 : 1
          const bName = b.name.toLowerCase().includes(q) ? 0 : 1
          return (
            aName - bName ||
            kitchenRatingCount(b.kitchenId) - kitchenRatingCount(a.kitchenId)
          )
        })
      }
  }

  return results
}

/**
 * Free-text kitchen search across a kitchen's name, tagline, about, area and
 * delivery areas. Needs a query — browsing with no text stays dish-only. Dish
 * filters carry over: a kitchen only matches a category / max price when it has
 * a dish that does. Name matches rank first, then the `rating` sort or review count.
 */
export function searchKitchens(
  kitchens: Kitchen[],
  dishes: Dish[],
  query: string,
  filters: SearchFilters = {},
): Kitchen[] {
  const q = query.trim().toLowerCase()
  if (!q) return []

  const dishFilter = filters.category || filters.maxPrice
  const withMatchingDish = dishFilter
    ? new Set(
        dishes
          .filter(
            (d) =>
              (!filters.category || d.categorySlug === filters.category) &&
              (!filters.maxPrice || dishPrice(d) <= filters.maxPrice),
          )
          .map((d) => d.kitchenId),
      )
    : undefined

  const results = kitchens.filter((kitchen) => {
    if (filters.minRating && kitchen.rating < filters.minRating) return false
    if (withMatchingDish && !withMatchingDish.has(kitchen.id)) return false
    const haystack = [
      kitchen.name,
      kitchen.tagline,
      kitchen.about,
      kitchen.area,
      ...kitchen.deliveryAreas,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })

  const nameRank = (k: Kitchen) => (k.name.toLowerCase().includes(q) ? 0 : 1)
  return results.sort((a, b) =>
    filters.sort === 'rating'
      ? b.rating - a.rating || b.ratingCount - a.ratingCount
      : nameRank(a) - nameRank(b) || b.ratingCount - a.ratingCount,
  )
}

// --- ratings --------------------------------------------------------

export type RatingSummary = {
  average: number
  count: number
  /** Star rows 5→1 with the count and 0–1 share of the total. */
  breakdown: { stars: number; count: number; ratio: number }[]
}

export function summarizeRatings(ratings: number[]): RatingSummary {
  const count = ratings.length
  const total = ratings.reduce((sum, r) => sum + r, 0)
  const breakdown = [5, 4, 3, 2, 1].map((stars) => {
    const n = ratings.filter((r) => Math.round(r) === stars).length
    return { stars, count: n, ratio: count > 0 ? n / count : 0 }
  })
  return { average: count > 0 ? total / count : 0, count, breakdown }
}

/**
 * A kitchen's headline rating. Exact — including the per-star breakdown — once
 * that kitchen's reviews are loaded; otherwise the cached `kitchens.rating`
 * aggregate with an empty breakdown. Callers that draw the star bars should
 * skip them while `breakdown` is empty.
 */
export function ratingSummaryFor(
  kitchen: Pick<Kitchen, 'rating' | 'ratingCount'>,
  reviews?: Review[],
): RatingSummary {
  if (reviews && reviews.length > 0)
    return summarizeRatings(reviews.map((r) => r.rating))
  return { average: kitchen.rating, count: kitchen.ratingCount, breakdown: [] }
}

// --- kitchen of the week ------------------------------------------------

/** An admin's pick for one week (a `featured_kitchens` row). */
export type FeaturedOverride = {
  kitchenId: string
  /** Promo line shown instead of the kitchen's tagline. Empty = use the tagline. */
  headline: string
  /** Banner photo shown instead of the kitchen's cover. */
  imageUrl?: string
}

export type FeaturedKitchenRow = {
  kitchen_id: string
  headline: string | null
  image_url: string | null
}

export function rowToFeaturedOverride(
  row: FeaturedKitchenRow,
): FeaturedOverride {
  return {
    kitchenId: row.kitchen_id,
    headline: row.headline ?? '',
    imageUrl: row.image_url ?? undefined,
  }
}

export type FeaturedKitchen = {
  kitchen: Kitchen
  headline: string
  imageUrl?: string
  /** True when an admin scheduled it; false for the automatic weekly pick. */
  isCurated: boolean
}

/**
 * The Monday that opens `date`'s week, as `YYYY-MM-DD` in the device's local
 * time — the key `featured_kitchens.week_start` is stored under.
 */
export function weekStartKey(date: Date = new Date()): string {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  const mm = String(monday.getMonth() + 1).padStart(2, '0')
  const dd = String(monday.getDate()).padStart(2, '0')
  return `${monday.getFullYear()}-${mm}-${dd}`
}

/** Small stable string hash (FNV-1a) so every device picks the same kitchen. */
function hashString(value: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/**
 * This week's featured kitchen. An admin override wins while its kitchen is
 * still in the catalog. Otherwise the week key seeds a stable pick among
 * kitchens that have an available dish and a photo to show, preferring ones in
 * the customer's area — so it rotates weekly and every device agrees.
 */
export function pickFeaturedKitchen(
  kitchens: Kitchen[],
  dishes: Dish[],
  weekKey: string,
  override?: FeaturedOverride | null,
  areaName?: string,
): FeaturedKitchen | undefined {
  const coverFor = (kitchenId: string) =>
    getKitchen(kitchens, kitchenId)?.imageUrl ??
    dishes.find((d) => d.kitchenId === kitchenId && d.imageUrl)?.imageUrl

  if (override) {
    const kitchen = getKitchen(kitchens, override.kitchenId)
    if (kitchen) {
      return {
        kitchen,
        headline: override.headline || kitchen.tagline,
        imageUrl: override.imageUrl ?? coverFor(kitchen.id),
        isCurated: true,
      }
    }
  }

  const withMenu = new Set(
    dishes.filter(isDishAvailable).map((d) => d.kitchenId),
  )
  const eligible = kitchens
    .filter((k) => withMenu.has(k.id) && coverFor(k.id))
    .sort((a, b) => a.id.localeCompare(b.id))
  const area = areaName?.toLowerCase()
  const local = area
    ? eligible.filter((k) => k.area.toLowerCase().startsWith(area))
    : []
  const pool = local.length > 0 ? local : eligible
  if (pool.length === 0) return undefined

  const kitchen = pool[hashString(weekKey) % pool.length]
  return {
    kitchen,
    headline: kitchen.tagline,
    imageUrl: coverFor(kitchen.id),
    isCurated: false,
  }
}
