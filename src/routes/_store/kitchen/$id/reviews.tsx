import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { PencilSimpleIcon } from '@phosphor-icons/react'
import { ButtonLink } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import { Meter } from '#/components/ui/StatCard'
import { Stars } from '#/components/domain'
import { reviews } from '#/lib/mock'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/reviews')({
  component: Reviews,
})

// TODO(data): R kitchen_reviews view (anonymous; is_mine flags the caller's own review).
function Reviews() {
  const k = kitchenRoute.useLoaderData()
  const list = reviews.filter((r) => r.kitchenId === k.id)
  const mine = list.find((r) => r.isMine)
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <Card className="h-fit p-5">
        <p className="font-display text-5xl font-semibold tracking-tight text-fg">
          {k.rating.toFixed(1)}
        </p>
        <Stars value={Math.round(k.rating)} />
        <p className="mt-1 text-sm text-fg-muted">{k.ratingCount} reviews</p>
        <ul className="mt-5 flex flex-col gap-2">
          {[5, 4, 3, 2, 1].map((n) => {
            const count = list.filter((r) => r.rating === n).length
            return (
              <li
                key={n}
                className="flex items-center gap-2 text-xs text-fg-muted"
              >
                <span className="w-3">{n}</span>
                <Meter
                  size="sm"
                  label={`${n} star`}
                  value={list.length ? count / list.length : 0}
                  tone="warning"
                />
              </li>
            )
          })}
        </ul>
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
        {list.map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex items-center justify-between gap-2">
              <Stars value={r.rating} />
              <span className="flex items-center gap-2 text-xs text-fg-subtle">
                {r.isMine ? <Badge tone="brand">Your review</Badge> : null}
                {r.createdAt}
              </span>
            </div>
            <p className="mt-3 text-fg">{r.body}</p>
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
      </div>
    </div>
  )
}
