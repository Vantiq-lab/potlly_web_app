import { createServerFn } from '@tanstack/react-start'
import { getSupabaseServerClient } from './supabase/server'
import { DISH_REVIEW_COLUMNS, rowToDishReview } from './dish-reviews'
import type { DishReview, DishReviewRow } from './dish-reviews'

/**
 * Dish review reads for route loaders. They go through `dish_reviews_public`
 * (a definer view that does its own visibility filtering, never returns an
 * author id, and returns `order_id` only on the caller's own reviews), using
 * the per-request client so `is_mine` reflects the signed-in user. Writes are
 * RPCs from the browser (`dish-reviews-client.ts`). Mirrors mobile's
 * dish-reviews-store and chef-reviews-store.
 */
async function fetchReviews(
  column: 'dish_id' | 'kitchen_id' | 'is_mine',
  value: string | boolean,
): Promise<DishReview[]> {
  const { data, error } = await getSupabaseServerClient()
    .from('dish_reviews_public')
    .select(DISH_REVIEW_COLUMNS)
    .eq(column, value)
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw new Error(error.message)
  return (data as unknown as DishReviewRow[]).map(rowToDishReview)
}

/** Every review of one dish, newest first. */
export const fetchDishReviews = createServerFn({ method: 'GET' })
  .validator((dishId: string) => dishId)
  .handler(({ data: dishId }) => fetchReviews('dish_id', dishId))

/** Every dish review the signed-in user has written, newest first. */
export const fetchMyDishReviews = createServerFn({ method: 'GET' }).handler(
  async (): Promise<DishReview[]> => {
    const supabase = getSupabaseServerClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return []
    return fetchReviews('is_mine', true)
  },
)

/** All dish reviews on one kitchen's dishes (the chef's list). */
export const fetchKitchenDishReviews = createServerFn({ method: 'GET' })
  .validator((kitchenId: string) => kitchenId)
  .handler(({ data: kitchenId }) => fetchReviews('kitchen_id', kitchenId))
