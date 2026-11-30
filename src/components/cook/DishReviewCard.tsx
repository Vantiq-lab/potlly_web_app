import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { FlagIcon, ProhibitIcon } from '@phosphor-icons/react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Modal } from '../ui/Modal'
import { DishReviewItem } from '../DishReviews'
import type { DishReview } from '#/lib/dish-reviews'
import {
  blockDishReviewAuthor,
  replyToDishReview,
  reportDishReview,
} from '#/lib/dish-reviews-client'

/** One dish review on the chef's list: public reply, report and block. */
export function DishReviewCard({ review }: { review: DishReview }) {
  const router = useRouter()
  const [reply, setReply] = useState(review.reply)
  const [editing, setEditing] = useState(!review.reply)
  const [busy, setBusy] = useState(false)
  const [blocking, setBlocking] = useState(false)
  const [reason, setReason] = useState('')

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true)
    try {
      await action()
      toast.success(success)
      await router.invalidate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That did not work.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="p-5">
      {/* The reply shows inside the item; the form below posts or edits it. */}
      <DishReviewItem
        review={review}
        showDish
        actions={
          <div className="mt-3 flex flex-col gap-2">
            {editing ? (
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  void run(
                    async () => {
                      await replyToDishReview(review.id, reply)
                      setEditing(false)
                    },
                    reply.trim() ? 'Reply posted' : 'Reply removed',
                  )
                }}
              >
                <label
                  htmlFor={`dish-reply-${review.id}`}
                  className="text-[13px] font-medium text-fg"
                >
                  {review.reply ? 'Edit your reply' : 'Reply publicly'}
                </label>
                <textarea
                  id={`dish-reply-${review.id}`}
                  rows={2}
                  maxLength={500}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  className="rounded-control border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-brand focus:outline-none"
                />
                <div className="flex gap-2">
                  <Button size="sm" type="submit" disabled={busy}>
                    {review.reply ? 'Save reply' : 'Post reply'}
                  </Button>
                  {review.reply ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      type="button"
                      onClick={() => {
                        setReply(review.reply)
                        setEditing(false)
                      }}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              {!editing ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setEditing(true)}
                >
                  Edit reply
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="ghost"
                icon={<FlagIcon size={14} />}
                disabled={busy}
                onClick={() =>
                  void run(
                    () =>
                      reportDishReview({
                        reviewId: review.id,
                        kitchenId: review.kitchenId,
                        snapshot: {
                          dish: review.dishName,
                          rating: review.rating,
                          comment: review.comment,
                        },
                      }),
                    'Reported. Thanks for letting us know',
                  )
                }
              >
                Report
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<ProhibitIcon size={14} />}
                onClick={() => setBlocking(true)}
              >
                Block reviewer
              </Button>
            </div>
          </div>
        }
      />
      <Modal
        open={blocking}
        onClose={() => setBlocking(false)}
        title="Block this reviewer?"
        description="They can no longer review your kitchen or its dishes. You won't learn who they are."
        footer={
          <>
            <Button variant="secondary" onClick={() => setBlocking(false)}>
              Keep them
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await blockDishReviewAuthor(review.id, reason)
                  setBlocking(false)
                }, 'Reviewer blocked')
              }
            >
              Block reviewer
            </Button>
          </>
        }
      >
        <label
          htmlFor={`block-reason-${review.id}`}
          className="mb-1 block text-[13px] font-medium text-fg"
        >
          Reason (optional)
        </label>
        <textarea
          id={`block-reason-${review.id}`}
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-control border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-brand focus:outline-none"
        />
      </Modal>
    </Card>
  )
}
