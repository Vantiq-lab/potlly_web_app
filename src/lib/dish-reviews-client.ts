import { getSupabaseBrowserClient } from './supabase/client'
import type { DishReviewInput } from './dish-reviews'

/**
 * Dish review writes (browser). Clients have no table access: every write is a
 * security-definer RPC that checks the order is the caller's and completed, so
 * callers show error.message as written. Mirrors mobile's dish-reviews-store
 * and chef-reviews-store. Callers re-read with `router.invalidate()`.
 */
export async function submitDishReviews(
  orderId: string,
  entries: DishReviewInput[],
) {
  if (entries.length === 0) return
  const { error } = await getSupabaseBrowserClient().rpc(
    'submit_dish_reviews',
    {
      p_order_id: orderId,
      p_reviews: entries.map((e) => ({
        dish_id: e.dishId,
        rating: e.rating,
        comment: e.comment.trim() || null,
      })),
    },
  )
  if (error) throw new Error(error.message)
}

export async function deleteDishReview(reviewId: string) {
  const { error } = await getSupabaseBrowserClient().rpc('delete_dish_review', {
    p_review_id: reviewId,
  })
  if (error) throw new Error(error.message)
}

/** Chef only. An empty reply clears it. */
export async function replyToDishReview(reviewId: string, reply: string) {
  const { error } = await getSupabaseBrowserClient().rpc(
    'reply_to_dish_review',
    { review_id: reviewId, reply_text: reply.trim() || null },
  )
  if (error) throw new Error(error.message)
}

/**
 * Chef only: stop this reviewer from reviewing the kitchen or its dishes again.
 * The server resolves the author and never returns it.
 */
export async function blockDishReviewAuthor(reviewId: string, reason?: string) {
  const { error } = await getSupabaseBrowserClient().rpc(
    'block_dish_review_author',
    { target_review_id: reviewId, block_reason: reason?.trim() || null },
  )
  if (error) throw new Error(error.message)
}

/**
 * Flag a dish review for admin review (`content_reports` is insert-only, so
 * nothing reads it back). Mirrors mobile's `reportContent`.
 */
export async function reportDishReview(params: {
  reviewId: string
  kitchenId: string
  snapshot: Record<string, unknown>
}) {
  const supabase = getSupabaseBrowserClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Sign in to report content')
  const { error } = await supabase.from('content_reports').insert({
    reporter_id: auth.user.id,
    target_type: 'dish_review',
    target_id: params.reviewId,
    kitchen_id: params.kitchenId,
    details: null,
    content_snapshot: params.snapshot,
  })
  if (error) throw new Error(error.message)
}
