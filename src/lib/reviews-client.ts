import { getSupabaseBrowserClient } from './supabase/client'

/**
 * Customer review writes, mirroring HomeCookVenture/src/stores/reviews-store.ts.
 * `unique (kitchen_id, author_id)` makes create and edit the same upsert. A
 * trigger recomputes kitchens.rating / rating_count: never write those here.
 * The reviews_guard_columns trigger pins kitchen_id and author_id on edits.
 */
export async function submitReview(params: {
  kitchenId: string
  authorId: string
  rating: number
  comment: string
  orderedHere: boolean
}) {
  const { error } = await getSupabaseBrowserClient()
    .from('reviews')
    .upsert(
      {
        kitchen_id: params.kitchenId,
        author_id: params.authorId,
        rating: params.rating,
        comment: params.comment.trim() || null,
        ordered_here: params.orderedHere,
      },
      { onConflict: 'kitchen_id,author_id' },
    )
  if (error) throw new Error(error.message)
}

export async function deleteReview(kitchenId: string, authorId: string) {
  const { error } = await getSupabaseBrowserClient()
    .from('reviews')
    .delete()
    .eq('kitchen_id', kitchenId)
    .eq('author_id', authorId)
  if (error) throw new Error(error.message)
}

// --- chef side (mirrors mobile's chef-reviews-store and moderation.ts) ---

export type ReplyResult = { reply: string; repliedAt: string | null }

/**
 * Chef only: post, edit or (with empty text) clear the public reply. The
 * `reply_to_review` RPC is the only path that can touch a review row without
 * being able to change the customer's rating or comment. Returns the server's
 * values so the caller settles on them.
 */
export async function replyToReview(
  reviewId: string,
  text: string,
): Promise<ReplyResult> {
  const { data, error } = await getSupabaseBrowserClient().rpc(
    'reply_to_review',
    { review_id: reviewId, reply_text: text.trim() || null },
  )
  if (error) throw new Error(error.message)
  const result = data as {
    reply: string | null
    replied_at: string | null
  } | null
  return { reply: result?.reply ?? '', repliedAt: result?.replied_at ?? null }
}

/**
 * Chef only: stop this reviewer from reviewing the kitchen again. The server
 * resolves the author and never returns it, so reviews stay anonymous.
 */
export async function blockReviewAuthor(reviewId: string, reason?: string) {
  const { error } = await getSupabaseBrowserClient().rpc(
    'block_review_author',
    { target_review_id: reviewId, block_reason: reason?.trim() || null },
  )
  if (error) throw new Error(error.message)
}

/** Flag a kitchen review for admin review (`content_reports` is insert-only). */
export async function reportReview(params: {
  reviewId: string
  kitchenId: string
  snapshot: Record<string, unknown>
}) {
  const supabase = getSupabaseBrowserClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Sign in to report content')
  const { error } = await supabase.from('content_reports').insert({
    reporter_id: auth.user.id,
    target_type: 'review',
    target_id: params.reviewId,
    kitchen_id: params.kitchenId,
    details: null,
    content_snapshot: params.snapshot,
  })
  if (error) throw new Error(error.message)
}
