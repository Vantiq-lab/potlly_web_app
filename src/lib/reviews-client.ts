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
