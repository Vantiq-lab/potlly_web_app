import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { SegmentTabs } from '#/components/ui/Tabs'
import { Meter } from '#/components/ui/StatCard'
import { Stars } from '#/components/domain'
import { DishReviewCard } from '#/components/cook/DishReviewCard'
import { KitchenReviewCard } from '#/components/cook/KitchenReviewCard'
import { dishRatingLines } from '#/lib/dish-reviews'
import { fetchKitchenDishReviews } from '#/lib/dish-reviews-server'
import {
  fetchKitchen,
  fetchKitchenReviews,
  fetchMyKitchen,
} from '#/lib/catalog-server'
import type { DishReview } from '#/lib/dish-reviews'

export const Route = createFileRoute('/cook/reviews')({
  // Mirrors mobile's chef-reviews-store: the anonymised kitchen_reviews view
  // and dish_reviews_public, both filtered to the chef's own kitchen.
  loader: async () => {
    const kitchen = await fetchMyKitchen()
    if (!kitchen) {
      return {
        reviews: [],
        rating: 0,
        ratingCount: 0,
        dishReviews: [],
        dishRatings: [],
      }
    }
    const [reviews, dishReviews, page] = await Promise.all([
      fetchKitchenReviews({ data: kitchen.id }),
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
    // kitchens.rating / rating_count are kept by a trigger; never computed here.
    return {
      reviews,
      rating: kitchen.rating,
      ratingCount: kitchen.ratingCount,
      dishReviews,
      dishRatings,
    }
  },
  head: () => ({ meta: [{ title: 'Reviews | Potlly' }] }),
  component: CookReviews,
})

function CookReviews() {
  const { reviews, rating, ratingCount, dishReviews, dishRatings } =
    Route.useLoaderData()
  const [tab, setTab] = useState<'kitchen' | 'dishes'>('kitchen')
  const [filter, setFilter] = useState<'all' | 'unanswered'>('all')
  const list = reviews.filter((r) => filter === 'all' || !r.reply)
  const unanswered = reviews.filter((r) => !r.reply).length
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
            { value: 'kitchen', label: 'Kitchen', count: reviews.length },
            { value: 'dishes', label: 'Dishes', count: dishReviews.length },
          ]}
        />
      </div>
      {tab === 'dishes' ? (
        <DishReviewsPanel items={dishReviews} ratings={dishRatings} />
      ) : reviews.length === 0 ? (
        <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
          No kitchen reviews yet. Customers can review your kitchen once they
          have ordered.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
          <Card className="h-fit p-5">
            <p className="font-display text-5xl font-semibold tracking-tight text-fg">
              {ratingCount > 0 ? rating.toFixed(1) : '-'}
            </p>
            <Stars value={Math.round(rating)} />
            <p className="mt-1 text-sm text-fg-muted">
              {ratingCount} {ratingCount === 1 ? 'rating' : 'ratings'}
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
                  count: unanswered,
                },
              ]}
            />
            {list.map((r) => (
              <KitchenReviewCard key={`${r.id}-${r.repliedAt}`} review={r} />
            ))}
            {list.length === 0 ? (
              <p className="py-8 text-center text-sm text-fg-muted">
                You've replied to every review.
              </p>
            ) : null}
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
