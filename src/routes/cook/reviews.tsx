import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { FlagIcon, ProhibitIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { SegmentTabs } from '#/components/ui/Tabs'
import { Meter } from '#/components/ui/StatCard'
import { Stars } from '#/components/domain'
import { DishReviewCard } from '#/components/cook/DishReviewCard'
import { dishRatingLines } from '#/lib/dish-reviews'
import { fetchKitchenDishReviews } from '#/lib/dish-reviews-server'
import { fetchKitchen, fetchMyKitchen } from '#/lib/catalog-server'
import { myKitchen, reviews } from '#/lib/mock'
import type { DishReview } from '#/lib/dish-reviews'

export const Route = createFileRoute('/cook/reviews')({
  // Dish reviews are live; the kitchen reviews below are still placeholders.
  loader: async () => {
    const kitchen = await fetchMyKitchen()
    if (!kitchen) return { dishReviews: [], dishRatings: [] }
    const [dishReviews, page] = await Promise.all([
      fetchKitchenDishReviews({ data: kitchen.id }),
      fetchKitchen({ data: kitchen.id }),
    ])
    // The server's per-dish averages (latest review per customer). Only
    // published kitchens have a page, so unpublished ones fall back to the
    // plain average of the reviews.
    const dishRatings = (page?.dishes ?? []).map((d) => ({
      dishId: d.id,
      rating: d.rating,
      ratingCount: d.ratingCount,
    }))
    return { dishReviews, dishRatings }
  },
  component: CookReviews,
})

// TODO(data): R kitchen_reviews; W rpc reply_to_review; report -> content_reports; block -> rpc block_review_author.
function CookReviews() {
  const { dishReviews, dishRatings } = Route.useLoaderData()
  const [tab, setTab] = useState<'kitchen' | 'dishes'>('kitchen')
  const [filter, setFilter] = useState<'all' | 'unanswered'>('all')
  const list = reviews.filter((r) => filter === 'all' || !r.reply)
  const dist = [5, 4, 3, 2, 1].map((n) => ({
    n,
    count: reviews.filter((r) => r.rating === n).length,
  }))

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Reviews are anonymous. Reply publicly to thank customers or address a problem."
      />
      <div className="mb-4">
        <SegmentTabs
          label="Review type"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'kitchen', label: 'Kitchen' },
            { value: 'dishes', label: 'Dishes', count: dishReviews.length },
          ]}
        />
      </div>
      {tab === 'dishes' ? (
        <DishReviewsPanel items={dishReviews} ratings={dishRatings} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
          <Card className="h-fit p-5">
            <p className="font-display text-5xl font-semibold tracking-tight text-fg">
              {myKitchen.rating.toFixed(1)}
            </p>
            <Stars value={Math.round(myKitchen.rating)} />
            <p className="mt-1 text-sm text-fg-muted">
              {myKitchen.ratingCount} reviews
            </p>
            <ul className="mt-5 flex flex-col gap-2">
              {dist.map((d) => (
                <li
                  key={d.n}
                  className="flex items-center gap-2 text-xs text-fg-muted"
                >
                  <span className="w-3 tabular-nums">{d.n}</span>
                  <Meter
                    size="sm"
                    label={`${d.n} star reviews`}
                    value={d.count / reviews.length}
                    tone={
                      d.n >= 4 ? 'positive' : d.n === 3 ? 'warning' : 'brand'
                    }
                  />
                  <span className="w-4 text-right tabular-nums">{d.count}</span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="flex flex-col gap-3">
            <SegmentTabs
              label="Filter reviews"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: reviews.length },
                {
                  value: 'unanswered',
                  label: 'Needs a reply',
                  count: reviews.filter((r) => !r.reply).length,
                },
              ]}
            />
            {list.map((r) => (
              <Card key={r.id} className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <Stars value={r.rating} />
                  <span className="text-xs text-fg-subtle">{r.createdAt}</span>
                </div>
                <p className="mt-3 text-[15px] text-fg">{r.body}</p>
                {r.reply ? (
                  <div className="mt-4 rounded-tile border-l-2 border-brand bg-surface-sunken px-4 py-3">
                    <p className="text-xs font-medium text-fg-muted">
                      Your reply
                    </p>
                    <p className="mt-1 text-sm text-fg">{r.reply}</p>
                  </div>
                ) : (
                  <form
                    className="mt-4 flex flex-col gap-2"
                    onSubmit={(e) => e.preventDefault()}
                  >
                    <label
                      htmlFor={`reply-${r.id}`}
                      className="text-[13px] font-medium text-fg"
                    >
                      Reply publicly
                    </label>
                    <textarea
                      id={`reply-${r.id}`}
                      rows={2}
                      className="rounded-control border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-brand focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm" type="submit">
                        Post reply
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<FlagIcon size={14} />}
                      >
                        Report
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<ProhibitIcon size={14} />}
                      >
                        Block reviewer
                      </Button>
                    </div>
                  </form>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

/** "Your dishes" (lowest average first) and every dish review, with replies. */
function DishReviewsPanel({
  items,
  ratings,
}: {
  items: DishReview[]
  ratings: { dishId: string; rating: number; ratingCount: number }[]
}) {
  const lines = dishRatingLines(
    items,
    new Map(ratings.map((r) => [r.dishId, r])),
  )
  if (items.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
        No dish reviews yet. Customers can rate each dish once an order is
        completed.
      </p>
    )
  }
  return (
    <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <Card className="h-fit p-5">
        <h2 className="text-[15px] font-semibold text-fg">Your dishes</h2>
        <p className="mt-0.5 text-xs text-fg-muted">Lowest rated first.</p>
        <ul className="mt-4 flex flex-col gap-3">
          {lines.map((l) => (
            <li key={l.dishId} className="flex items-center gap-3 text-sm">
              <span className="min-w-0 flex-1 truncate text-fg">
                {l.dishName}
              </span>
              <Stars value={Math.round(l.average)} size={12} />
              <span className="w-14 text-right text-xs text-fg-muted tabular-nums">
                {l.average.toFixed(1)} ({l.count})
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <div className="flex flex-col gap-3">
        {items.map((r) => (
          <DishReviewCard key={r.id} review={r} />
        ))}
      </div>
    </div>
  )
}
