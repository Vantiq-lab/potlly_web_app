import { useState } from 'react'
import {
  createFileRoute,
  getRouteApi,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { toast } from 'sonner'
import { StarIcon } from '@phosphor-icons/react'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { TextArea } from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { cx } from '#/lib/cx'
import { deleteReview, submitReview } from '#/lib/reviews-client'
import { useSession } from '#/lib/useSession'
import { requireSession } from '#/lib/session'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/review')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: WriteReview,
})

// Mirrors mobile's review screen and reviews-store submit/remove.
function WriteReview() {
  const { kitchen: k, reviews } = kitchenRoute.useLoaderData()
  const mine = reviews.find((r) => r.isMine)
  const session = useSession()
  const router = useRouter()
  const navigate = useNavigate()
  const [rating, setRating] = useState(mine?.rating ?? 0)
  const [comment, setComment] = useState(mine?.comment ?? '')
  const [orderedHere, setOrderedHere] = useState(mine?.orderedHere ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>, done: string) {
    if (!session) return
    setBusy(true)
    setError(null)
    try {
      await action()
      toast.success(done)
      // Reloads reviews and the catalog (the trigger just changed kitchens.rating).
      await router.invalidate()
      await navigate({ to: '/kitchen/$id/reviews', params: { id: k.id } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setBusy(false)
    }
  }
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
        onSubmit={(e) => {
          e.preventDefault()
          if (!session || rating === 0) return
          void run(
            () =>
              submitReview({
                kitchenId: k.id,
                authorId: session.userId,
                rating,
                comment,
                orderedHere,
              }),
            mine ? 'Review updated' : 'Review posted',
          )
        }}
      >
        <FormError message={error} />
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
          label="What did you order, and how was it? (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={5}
        />
        <label className="flex items-center gap-2.5 text-sm text-fg">
          <input
            type="checkbox"
            checked={orderedHere}
            onChange={(e) => setOrderedHere(e.target.checked)}
            className="size-4 accent-[var(--brand)]"
          />
          I ordered from this kitchen
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={rating === 0 || busy}>
            {busy ? 'Saving...' : mine ? 'Update review' : 'Post review'}
          </Button>
          {mine && session ? (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() =>
                void run(
                  () => deleteReview(k.id, session.userId),
                  'Review deleted',
                )
              }
            >
              Delete review
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  )
}
