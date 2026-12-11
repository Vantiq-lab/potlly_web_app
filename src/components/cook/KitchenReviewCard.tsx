import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { FlagIcon, ProhibitIcon } from '@phosphor-icons/react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Modal } from '../ui/Modal'
import { Stars } from '../domain'
import type { Review } from '#/lib/catalog'
import { relativeTimeSince } from '#/lib/catalog-constants'
import {
  blockReviewAuthor,
  replyToReview,
  reportReview,
} from '#/lib/reviews-client'

/**
 * One kitchen review on the chef's list (mobile's chef reviews screen): the
 * public reply, report and block. Reviews are anonymous, so there is no name.
 * The reply is optimistic and settles on the server's values.
 */
export function KitchenReviewCard({ review }: { review: Review }) {
  const router = useRouter()
  const [saved, setSaved] = useState(review.reply)
  const [draft, setDraft] = useState(review.reply)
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

  async function onReply() {
    const previous = saved
    const text = draft.trim()
    setSaved(text)
    setEditing(!text)
    setBusy(true)
    try {
      const result = await replyToReview(review.id, text)
      setSaved(result.reply)
      setDraft(result.reply)
      toast.success(text ? 'Reply posted' : 'Reply removed')
      await router.invalidate()
    } catch (err) {
      setSaved(previous)
      setEditing(true)
      toast.error(
        err instanceof Error ? err.message : 'Could not post your reply',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <Stars value={review.rating} />
        <span className="text-xs text-fg-subtle">
          {relativeTimeSince(review.createdAt)}
          {review.orderedHere ? ', ordered here' : ''}
        </span>
      </div>
      {review.comment ? (
        <p className="mt-3 text-[15px] whitespace-pre-line text-fg">
          {review.comment}
        </p>
      ) : (
        <p className="mt-3 text-sm text-fg-muted italic">
          Rated without a comment.
        </p>
      )}

      {saved && !editing ? (
        <div className="mt-4 rounded-tile border-l-2 border-brand bg-surface-sunken px-4 py-3">
          <p className="text-xs font-medium text-fg-muted">Your reply</p>
          <p className="mt-1 text-sm whitespace-pre-line text-fg">{saved}</p>
        </div>
      ) : null}

      <div className="mt-4 flex flex-col gap-2">
        {editing ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void onReply()
            }}
          >
            <label
              htmlFor={`reply-${review.id}`}
              className="text-[13px] font-medium text-fg"
            >
              {saved ? 'Edit your reply' : 'Reply publicly'}
            </label>
            <textarea
              id={`reply-${review.id}`}
              rows={2}
              maxLength={500}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="rounded-control border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-brand focus:outline-none"
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                type="submit"
                disabled={busy || (!saved && !draft.trim())}
              >
                {saved ? 'Save reply' : 'Post reply'}
              </Button>
              {saved ? (
                <Button
                  size="sm"
                  variant="ghost"
                  type="button"
                  onClick={() => {
                    setDraft(saved)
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
                  reportReview({
                    reviewId: review.id,
                    kitchenId: review.kitchenId,
                    snapshot: {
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
                  await blockReviewAuthor(review.id, reason)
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
