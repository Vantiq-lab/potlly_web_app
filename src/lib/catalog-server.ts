import { createServerFn } from '@tanstack/react-start'
import { getSupabaseServerClient } from './supabase/server'
import {
  KITCHEN_COLUMNS,
  REVIEW_COLUMNS,
  DISH_COLUMNS,
  rowToDish,
  rowToFeaturedOverride,
  rowToKitchen,
  rowToReview,
  weekStartKey,
} from './catalog'
import type {
  Dish,
  DishRow,
  FeaturedOverride,
  Kitchen,
  KitchenRow,
  Review,
  ReviewRow,
} from './catalog'

/**
 * Catalog reads for route loaders. These run on the server during SSR (so
 * kitchen and dish pages ship real OG tags) and as server-function calls on
 * client navigation. They use the per-request client, so RLS sees the signed-in
 * user when there is one (needed for kitchen_reviews.is_mine) and anon otherwise.
 * Mirrors HomeCookVenture/src/stores/catalog-store.ts, featured-store.ts and reviews-store.ts.
 */

export interface Catalog {
  kitchens: Kitchen[]
  dishes: Dish[]
}

/** Published kitchens that have at least one dish, plus their dishes (mobile loads the whole catalog once, too). */
export const fetchCatalog = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Catalog> => {
    const supabase = getSupabaseServerClient()
    const [kitchensRes, dishesRes] = await Promise.all([
      supabase
        .from('kitchens')
        .select(KITCHEN_COLUMNS)
        .eq('is_published', true),
      supabase.from('dishes').select(DISH_COLUMNS),
    ])
    if (kitchensRes.error) throw new Error(kitchensRes.error.message)
    if (dishesRes.error) throw new Error(dishesRes.error.message)

    const published = (kitchensRes.data as unknown as KitchenRow[]).map(
      rowToKitchen,
    )
    const publishedIds = new Set(published.map((k) => k.id))
    const dishes = (dishesRes.data as unknown as DishRow[])
      .map(rowToDish)
      .filter((d) => publishedIds.has(d.kitchenId))
    // A kitchen with no dishes has nothing to order, so it stays out of the
    // storefront lists. Its own page (`fetchKitchen`) still opens by link.
    const withDishes = new Set(dishes.map((d) => d.kitchenId))
    const kitchens = published.filter((k) => withDishes.has(k.id))
    return { kitchens, dishes }
  },
)

export interface KitchenPage {
  kitchen: Kitchen
  dishes: Dish[]
}

/** One published kitchen with its menu, or null when it doesn't exist / isn't published. */
export const fetchKitchen = createServerFn({ method: 'GET' })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<KitchenPage | null> => {
    const supabase = getSupabaseServerClient()
    const [kitchenRes, dishesRes] = await Promise.all([
      supabase
        .from('kitchens')
        .select(KITCHEN_COLUMNS)
        .eq('id', id)
        .eq('is_published', true)
        .maybeSingle(),
      supabase.from('dishes').select(DISH_COLUMNS).eq('kitchen_id', id),
    ])
    if (kitchenRes.error) {
      // A malformed id (not a uuid) is a 404, not a server error.
      if (kitchenRes.error.code === '22P02') return null
      throw new Error(kitchenRes.error.message)
    }
    if (dishesRes.error) throw new Error(dishesRes.error.message)
    if (!kitchenRes.data) return null
    return {
      kitchen: rowToKitchen(kitchenRes.data),
      dishes: (dishesRes.data as unknown as DishRow[]).map(rowToDish),
    }
  })

/**
 * Today's date in America/Toronto as a local Date (weekStartKey reads local getters).
 * Matches admin_private.current_week() in the admin dashboard, and keeps SSR
 * deterministic instead of following the server's UTC clock.
 */
function torontoToday(): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value)
  return new Date(get('year'), get('month') - 1, get('day'))
}

/**
 * The admin's "kitchen of the week" override for this week, if any. The caller
 * falls back to pickFeaturedKitchen. Week key is Toronto's week.
 */
export const fetchFeaturedOverride = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{
    weekKey: string
    override: FeaturedOverride | null
  }> => {
    const weekKey = weekStartKey(torontoToday())
    const { data, error } = await getSupabaseServerClient()
      .from('featured_kitchens')
      .select('kitchen_id, headline, image_url')
      .eq('week_start', weekKey)
      .maybeSingle()
    if (error) throw new Error(error.message)
    return {
      weekKey,
      override: data ? rowToFeaturedOverride(data) : null,
    }
  },
)

/** Reviews from the anonymised kitchen_reviews view (newest first). */
export const fetchKitchenReviews = createServerFn({ method: 'GET' })
  .validator((kitchenId: string) => kitchenId)
  .handler(async ({ data: kitchenId }): Promise<Review[]> => {
    const { data, error } = await getSupabaseServerClient()
      .from('kitchen_reviews')
      .select(REVIEW_COLUMNS)
      .eq('kitchen_id', kitchenId)
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data as unknown as ReviewRow[]).map(rowToReview)
  })

/** The signed-in user's own reviews (is_mine on kitchen_reviews). */
export const fetchMyReviews = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Review[]> => {
    const { data, error } = await getSupabaseServerClient()
      .from('kitchen_reviews')
      .select(REVIEW_COLUMNS)
      .eq('is_mine', true)
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data as unknown as ReviewRow[]).map(rowToReview)
  },
)

/**
 * The signed-in chef's own kitchen (published or not), for the console's public
 * preview. RLS lets the owner read their row. Full chef data comes in Phase 3.
 */
export const fetchMyKitchen = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Kitchen | null> => {
    const supabase = getSupabaseServerClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return null
    const { data, error } = await supabase
      .from('kitchens')
      .select(KITCHEN_COLUMNS)
      .eq('owner_id', auth.user.id)
      .maybeSingle()
    if (error) throw new Error(error.message)
    return data ? rowToKitchen(data) : null
  },
)

/**
 * The chef's `kitchen_private` row (pickup address, e-Transfer email). Owner-only
 * under RLS; empty strings when the row doesn't exist yet. Mirrors mobile's
 * chef-menu-store `loadPrivate`. Writes are in kitchen-client.ts.
 */
export const fetchMyKitchenPrivate = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{ pickupAddress: string; etransferEmail: string }> => {
    const empty = { pickupAddress: '', etransferEmail: '' }
    const supabase = getSupabaseServerClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return empty
    const { data: kitchen, error: kitchenError } = await supabase
      .from('kitchens')
      .select('id')
      .eq('owner_id', auth.user.id)
      .maybeSingle<{ id: string }>()
    if (kitchenError) throw new Error(kitchenError.message)
    if (!kitchen) return empty
    const { data, error } = await supabase
      .from('kitchen_private')
      .select('pickup_address, etransfer_email')
      .eq('kitchen_id', kitchen.id)
      .maybeSingle<{
        pickup_address: string | null
        etransfer_email: string | null
      }>()
    if (error) throw new Error(error.message)
    return {
      pickupAddress: data?.pickup_address ?? '',
      etransferEmail: data?.etransfer_email ?? '',
    }
  },
)

/**
 * The signed-in chef's own dishes, available or not, newest first. Mirrors the
 * dishes half of mobile's chef-menu-store `load`. Empty when there's no kitchen.
 */
export const fetchMyDishes = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Dish[]> => {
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
    const { data, error } = await supabase
      .from('dishes')
      .select(DISH_COLUMNS)
      .eq('kitchen_id', kitchen.id)
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data as unknown as DishRow[]).map(rowToDish)
  },
)
