import { useState } from 'react'
import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { StarIcon } from '@phosphor-icons/react'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { TextArea } from '#/components/ui/Field'
import { cx } from '#/lib/cx'
import { reviews } from '#/lib/mock'
import { requireSession } from '#/lib/session'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/review')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: WriteReview,
})

// TODO(auth+data): requires a session; upsert own row in reviews (never touch kitchens.rating).
function WriteReview() {
  const k = kitchenRoute.useLoaderData()
  const mine = reviews.find((r) => r.kitchenId === k.id && r.isMine)
  const [rating, setRating] = useState(mine?.rating ?? 0)
  return (
    <Card className="max-w-xl p-6">
      <h2 className="font-display text-xl font-semibold tracking-tight text-fg">
        {mine ? 'Edit your review' : `Review ${k.name}`}
      </h2>
      <p className="mt-1 text-sm text-fg-muted">
        Reviews are anonymous. The kitchen sees your words, not your name.
      </p>
      <form
        className="mt-5 flex flex-col gap-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-fg">
            Your rating
          </legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} stars`}
                aria-pressed={rating === n}
                onClick={() => setRating(n)}
                className="rounded-md p-1 transition-transform active:scale-90"
              >
                <StarIcon
                  size={28}
                  weight={n <= rating ? 'fill' : 'regular'}
                  className={cx(n <= rating ? 'text-accent' : 'text-fg-subtle')}
                />
              </button>
            ))}
          </div>
        </fieldset>
        <TextArea
          label="What did you order, and how was it?"
          defaultValue={mine?.body}
          rows={5}
        />
        <Button type="submit" disabled={rating === 0} className="self-start">
          {mine ? 'Update review' : 'Post review'}
        </Button>
      </form>
    </Card>
  )
}
