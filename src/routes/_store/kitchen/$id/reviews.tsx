import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { PencilSimpleIcon } from '@phosphor-icons/react'
import { ButtonLink } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import { Meter } from '#/components/ui/StatCard'
import { Stars, formatDate } from '#/components/domain'
import { ratingSummaryFor } from '#/lib/catalog'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/reviews')({
  component: Reviews,
})

// kitchen_reviews is anonymous: no author id, only is_mine for the signed-in user.
function Reviews() {
  const { kitchen: k, reviews } = kitchenRoute.useLoaderData()
  const summary = ratingSummaryFor(k, reviews)
  const mine = reviews.find((r) => r.isMine)
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <Card className="h-fit p-5">
        <p className="font-display text-5xl font-semibold tracking-tight text-fg">
          {summary.count ? summary.average.toFixed(1) : '–'}
        </p>
        <Stars value={Math.round(summary.average)} />
        <p className="mt-1 text-sm text-fg-muted">
          {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
        </p>
        {summary.breakdown.length ? (
          <ul className="mt-5 flex flex-col gap-2">
            {summary.breakdown.map((b) => (
              <li
                key={b.stars}
                className="flex items-center gap-2 text-xs text-fg-muted"
              >
                <span className="w-3">{b.stars}</span>
                <Meter
                  size="sm"
                  label={`${b.stars} star reviews`}
                  value={b.ratio}
                  tone="warning"
                />
                <span className="w-4 text-right tabular-nums">{b.count}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <ButtonLink
          to="/kitchen/$id/review"
          params={{ id: k.id }}
          variant="secondary"
          className="mt-5 w-full"
          icon={<PencilSimpleIcon size={15} />}
        >
          {mine ? 'Edit your review' : 'Write a review'}
        </ButtonLink>
      </Card>
      <div className="flex flex-col gap-3">
        {reviews.map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex items-center justify-between gap-2">
              <Stars value={r.rating} />
              <span className="flex items-center gap-2 text-xs text-fg-subtle">
                {r.isMine ? <Badge tone="brand">Your review</Badge> : null}
                {r.orderedHere ? <Badge>Ordered here</Badge> : null}
                {formatDate(r.createdAt)}
              </span>
            </div>
            {r.comment ? <p className="mt-3 text-fg">{r.comment}</p> : null}
            {r.reply ? (
              <div className="mt-4 rounded-tile border-l-2 border-brand bg-surface-sunken px-4 py-3">
                <p className="text-xs font-medium text-fg-muted">
                  Reply from {k.name}
                </p>
                <p className="mt-1 text-sm text-fg">{r.reply}</p>
              </div>
            ) : null}
          </Card>
        ))}
        {reviews.length === 0 ? (
          <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
            No reviews yet. Order and be the first.
          </p>
        ) : null}
      </div>
    </div>
  )
}
