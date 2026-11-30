import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { StarIcon } from '@phosphor-icons/react'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { Modal } from './ui/Modal'
import { Stars } from './domain'
import { cx } from '#/lib/cx'
import { relativeTimeSince } from '#/lib/catalog-constants'
import {
  MAX_DISH_REVIEW_COMMENT,
  canRateOrder,
  myReviewsForOrder,
  orderRatingProgress,
  reviewableDishes,
} from '#/lib/dish-reviews'
import type { DishReview } from '#/lib/dish-reviews'
import { submitDishReviews } from '#/lib/dish-reviews-client'
import type { Order } from '#/lib/ordering'

/** Tap-to-rate stars. Tapping the current value again clears it. */
export function StarInput({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (next: number) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n === 1 ? '' : 's'}`}
          onClick={() => onChange(value === n ? 0 : n)}
          className="rounded p-0.5 transition-transform hover:scale-110"
        >
          <StarIcon
            size={26}
            weight={n <= value ? 'fill' : 'regular'}
            className={n <= value ? 'text-accent' : 'text-fg-subtle'}
          />
        </button>
      ))}
    </div>
  )
}

/**
 * "Rate your dishes" for one completed order: stars plus an optional comment
 * per dish, saved in one call (`submit_dish_reviews`). Re-saving edits that
 * order's review. Mobile: order/rate/[id].
 */
function RateDishesDialog({
  order,
  mine,
  onClose,
}: {
  order: Order
  mine: DishReview[]
  onClose: () => void
}) {
  const router = useRouter()
  const dishes = reviewableDishes(order)
  const existing = myReviewsForOrder(order.id, mine)
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(
      dishes.map((d) => {
        const review = existing.get(d.dishId)
        return [
          d.dishId,
          { rating: review?.rating ?? 0, comment: review?.comment ?? '' },
        ]
      }),
    ),
  )
  const [busy, setBusy] = useState(false)
  const rated = dishes.filter((d) => draft[d.dishId].rating > 0)

  async function save() {
    setBusy(true)
    try {
      await submitDishReviews(
        order.id,
        rated.map((d) => ({
          dishId: d.dishId,
          rating: draft[d.dishId].rating,
          comment: draft[d.dishId].comment,
        })),
      )
      toast.success('Thanks for rating your order')
      onClose()
      await router.invalidate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save that.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Rate your dishes"
      description={`From ${order.kitchenName}. Reviews are anonymous.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Not now
          </Button>
          <Button onClick={save} disabled={busy || rated.length === 0}>
            {busy ? 'Saving...' : 'Save ratings'}
          </Button>
        </>
      }
    >
      <ul className="flex max-h-[60vh] flex-col gap-5 overflow-y-auto pr-1">
        {dishes.map((d) => {
          const value = draft[d.dishId]
          return (
            <li key={d.dishId} className="flex flex-col gap-2">
              <p className="text-sm font-medium text-fg">{d.name}</p>
              <StarInput
                label={`Rating for ${d.name}`}
                value={value.rating}
                onChange={(rating) =>
                  setDraft((s) => ({
                    ...s,
                    [d.dishId]: { ...s[d.dishId], rating },
                  }))
                }
              />
              {value.rating > 0 ? (
                <textarea
                  rows={2}
                  maxLength={MAX_DISH_REVIEW_COMMENT}
                  value={value.comment}
                  onChange={(e) =>
                    setDraft((s) => ({
                      ...s,
                      [d.dishId]: { ...s[d.dishId], comment: e.target.value },
                    }))
                  }
                  placeholder="Add a comment (optional)"
                  aria-label={`Comment on ${d.name}`}
                  className="rounded-control border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-brand focus:outline-none"
                />
              ) : null}
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}

/** The completed-order card: "Rate your dishes · 1 of 3 rated". Hidden when nothing can be rated. */
export function OrderRatingCard({
  order,
  mine,
}: {
  order: Order
  mine: DishReview[]
}) {
  const [open, setOpen] = useState(false)
  if (!canRateOrder(order)) return null
  const { rated, total } = orderRatingProgress(order, mine)

  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 p-5 print:hidden">
      <div>
        <h2 className="text-[15px] font-semibold text-fg">Rate your dishes</h2>
        <p className="text-sm text-fg-muted">
          {rated} of {total} rated. Your review helps others pick what to order.
        </p>
      </div>
      <Button
        variant={rated === total ? 'secondary' : 'primary'}
        onClick={() => setOpen(true)}
      >
        {rated === 0
          ? 'Rate'
          : rated === total
            ? 'Edit ratings'
            : 'Keep rating'}
      </Button>
      {open ? (
        <RateDishesDialog
          order={order}
          mine={mine}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </Card>
  )
}

/** One dish review: stars, comment, the kitchen's public reply. */
export function DishReviewItem({
  review,
  showDish,
  actions,
}: {
  review: DishReview
  /** Show the dish's name above the stars (My reviews, the chef's list). */
  showDish?: boolean
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {showDish ? (
        <p className="text-sm font-medium text-fg">{review.dishName}</p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Stars value={review.rating} />
        <span className="text-xs text-fg-subtle">
          {relativeTimeSince(review.createdAt)}
        </span>
        {review.isMine ? (
          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
            Your review
          </span>
        ) : null}
      </div>
      {review.comment ? (
        <p className="text-sm text-fg">{review.comment}</p>
      ) : null}
      {review.reply ? (
        <div
          className={cx(
            'mt-1 rounded-tile border-l-2 border-brand bg-surface-sunken px-3 py-2',
          )}
        >
          <p className="text-xs font-medium text-fg-muted">
            Reply from the cook
          </p>
          <p className="mt-0.5 text-sm text-fg">{review.reply}</p>
        </div>
      ) : null}
      {actions}
    </div>
  )
}

const PREVIEW_COUNT = 3

/** A dish page's reviews: the latest few, with a toggle for the rest. */
export function DishReviewsSection({
  reviews = [],
}: {
  reviews?: DishReview[]
}) {
  const [all, setAll] = useState(false)
  if (reviews.length === 0) return null
  const shown = all ? reviews : reviews.slice(0, PREVIEW_COUNT)
  return (
    <section className="mt-10 max-w-2xl" aria-label="Dish reviews">
      <h2 className="font-display text-xl font-semibold tracking-tight text-fg">
        Reviews
        <span className="ml-2 text-sm font-normal text-fg-muted">
          {reviews.length}
        </span>
      </h2>
      <ul className="mt-4 flex flex-col divide-y divide-line">
        {shown.map((r) => (
          <li key={r.id} className="py-4 first:pt-0">
            <DishReviewItem review={r} />
          </li>
        ))}
      </ul>
      {reviews.length > PREVIEW_COUNT ? (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="mt-1 text-sm font-medium text-brand"
        >
          {all ? 'Show fewer' : `See all ${reviews.length} reviews`}
        </button>
      ) : null}
    </section>
  )
}
