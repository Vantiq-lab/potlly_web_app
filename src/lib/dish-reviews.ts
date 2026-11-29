// Ported from HomeCookVenture/src/lib/dish-reviews.ts (only import paths changed). Keep in sync with mobile.
import type { Order } from './ordering'

/**
 * Dish reviews: a rating (and optional comment) on one dish of one of the
 * customer's completed orders. Ordering the dish again unlocks a fresh review,
 * and every review is kept as history, but the dish's headline rating
 * (`Dish.rating`, from `dish_ratings`) averages only each customer's latest one.
 *
 * Reads go through the `dish_reviews_public` view (never returns an author id,
 * only `is_mine`, plus `order_id` on the caller's own reviews). Every write is
 * an RPC — `submit_dish_reviews`, `delete_dish_review`, `reply_to_dish_review`
 * — which checks the order is the caller's and completed. Migration:
 * `20261129000001_dish_reviews.sql`.
 */

export type DishReview = {
  id: string
  dishId: string
  kitchenId: string
  /** The dish's current name. */
  dishName: string
  /** Only set on the caller's own reviews. */
  orderId: string | null
  /** 1–5 */
  rating: number
  comment: string
  /** ISO timestamp — render with `relativeTimeSince`. */
  createdAt: string
  isMine: boolean
  /** The kitchen owner's public reply. Empty when there is none. */
  reply: string
  repliedAt: string | null
}

export type DishReviewRow = {
  id: string
  dish_id: string
  kitchen_id: string
  dish_name: string
  order_id: string | null
  rating: number
  comment: string | null
  created_at: string
  is_mine: boolean
  reply: string | null
  replied_at: string | null
}

/** Column list for `dish_reviews_public`, shared by the customer and chef stores. */
export const DISH_REVIEW_COLUMNS =
  'id, dish_id, kitchen_id, dish_name, order_id, rating, comment, created_at, is_mine, reply, replied_at'

export function rowToDishReview(row: DishReviewRow): DishReview {
  return {
    id: row.id,
    dishId: row.dish_id,
    kitchenId: row.kitchen_id,
    dishName: row.dish_name,
    orderId: row.order_id,
    rating: row.rating,
    comment: row.comment ?? '',
    createdAt: row.created_at,
    isMine: row.is_mine,
    reply: row.reply ?? '',
    repliedAt: row.replied_at,
  }
}

/** One entry sent to `submit_dish_reviews`. */
export type DishReviewInput = {
  dishId: string
  rating: number
  comment: string
}

export const MAX_DISH_REVIEW_COMMENT = 500

/** A dish of an order that can be rated: one per dish, even if it was on several lines. */
export type ReviewableDish = {
  dishId: string
  /** The name snapshot from the order. */
  name: string
}

/**
 * The dishes of `order` a customer can rate. Lines whose dish has since been
 * deleted (`dishId` null) are skipped; a dish on two lines appears once.
 */
export function reviewableDishes(
  order: Pick<Order, 'items'>,
): ReviewableDish[] {
  const seen = new Set<string>()
  const out: ReviewableDish[] = []
  for (const item of order.items) {
    if (!item.dishId || seen.has(item.dishId)) continue
    seen.add(item.dishId)
    out.push({ dishId: item.dishId, name: item.name })
  }
  return out
}

/** Whether an order can be rated at all (completed, with at least one dish still around). */
export function canRateOrder(
  order: Pick<Order, 'status' | 'kitchenId' | 'items'>,
): boolean {
  return (
    order.status === 'completed' &&
    !!order.kitchenId &&
    reviewableDishes(order).length > 0
  )
}

/** The caller's reviews for one order, keyed by dish id. */
export function myReviewsForOrder(
  orderId: string,
  mine: DishReview[],
): Map<string, DishReview> {
  const byDish = new Map<string, DishReview>()
  for (const review of mine) {
    if (review.orderId === orderId) byDish.set(review.dishId, review)
  }
  return byDish
}

/** How many of an order's dishes the caller has rated. */
export function orderRatingProgress(
  order: Pick<Order, 'id' | 'items'>,
  mine: DishReview[],
): { rated: number; total: number } {
  const dishes = reviewableDishes(order)
  const reviewed = myReviewsForOrder(order.id, mine)
  return {
    rated: dishes.filter((d) => reviewed.has(d.dishId)).length,
    total: dishes.length,
  }
}

/** Per-dish rating rows for the chef, lowest average first so a drop stands out. */
export type DishRatingLine = {
  dishId: string
  dishName: string
  average: number
  count: number
}

/**
 * Summarise a kitchen's dish reviews per dish, counting each customer's latest
 * review only — the same rule as `dish_ratings`. The view hides authors, so
 * "latest per customer" isn't recoverable here; this uses the server's figure
 * from the catalog when given (`ratings`), and otherwise falls back to the
 * plain average of the loaded reviews.
 */
export function dishRatingLines(
  reviews: DishReview[],
  ratings?: Map<string, { rating: number; ratingCount: number }>,
): DishRatingLine[] {
  const byDish = new Map<string, { name: string; sum: number; n: number }>()
  for (const review of reviews) {
    const entry = byDish.get(review.dishId) ?? {
      name: review.dishName,
      sum: 0,
      n: 0,
    }
    entry.sum += review.rating
    entry.n += 1
    byDish.set(review.dishId, entry)
  }
  return [...byDish.entries()]
    .map(([dishId, { name, sum, n }]) => {
      const server = ratings?.get(dishId)
      return server && server.ratingCount > 0
        ? {
            dishId,
            dishName: name,
            average: server.rating,
            count: server.ratingCount,
          }
        : { dishId, dishName: name, average: sum / n, count: n }
    })
    .sort((a, b) => a.average - b.average || b.count - a.count)
}
