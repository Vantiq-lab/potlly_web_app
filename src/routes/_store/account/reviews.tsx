import { useState } from 'react'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { SegmentTabs } from '#/components/ui/Tabs'
import { DishReviewItem } from '#/components/DishReviews'
import { Stars, formatDate } from '#/components/domain'
import { getKitchen } from '#/lib/catalog'
import { fetchMyReviews } from '#/lib/catalog-server'
import { deleteDishReview } from '#/lib/dish-reviews-client'
import { fetchMyDishReviews } from '#/lib/dish-reviews-server'
import { requireSession } from '#/lib/session'
import { useCatalog } from '#/lib/useCatalog'

export const Route = createFileRoute('/_store/account/reviews')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: async () => {
    const [kitchenReviews, dishReviews] = await Promise.all([
      fetchMyReviews(),
      fetchMyDishReviews(),
    ])
    return { kitchenReviews, dishReviews }
  },
  component: MyReviews,
})

function MyReviews() {
  const { kitchenReviews: mine, dishReviews } = Route.useLoaderData()
  const { kitchens } = useCatalog()
  const router = useRouter()
  const [tab, setTab] = useState<'kitchens' | 'dishes'>('kitchens')

  async function removeDishReview(id: string) {
    try {
      await deleteDishReview(id)
      toast('Review deleted')
      await router.invalidate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete that.')
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Your reviews"
        description="Only you can see that these are yours."
      />
      <div className="mb-4">
        <SegmentTabs
          label="Review type"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'kitchens', label: 'Kitchens', count: mine.length },
            { value: 'dishes', label: 'Dishes', count: dishReviews.length },
          ]}
        />
      </div>
      {tab === 'dishes' ? (
        <div className="flex flex-col gap-3">
          {dishReviews.map((r) => (
            <Card key={r.id} className="p-5">
              <DishReviewItem
                review={r}
                showDish
                actions={
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm font-medium">
                    <Link
                      to="/kitchen/$id/dish/$dishId"
                      params={{ id: r.kitchenId, dishId: r.dishId }}
                      className="text-brand"
                    >
                      View dish
                    </Link>
                    {r.orderId ? (
                      <Link
                        to="/orders/$id"
                        params={{ id: r.orderId }}
                        className="text-brand"
                      >
                        Edit
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void removeDishReview(r.id)}
                      className="text-fg-muted hover:text-negative"
                    >
                      Delete
                    </button>
                  </div>
                }
              />
            </Card>
          ))}
          {dishReviews.length === 0 ? (
            <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
              You haven't rated a dish yet. Rate the dishes on a completed order
              and they'll show here.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {mine.map((r) => {
            const k = getKitchen(kitchens, r.kitchenId)
            return (
              <Card key={r.id} className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <Link
                    to="/kitchen/$id"
                    params={{ id: r.kitchenId }}
                    className="font-medium text-fg hover:text-brand"
                  >
                    {k?.name ?? 'Kitchen'}
                  </Link>
                  <Link
                    to="/kitchen/$id/review"
                    params={{ id: r.kitchenId }}
                    className="text-sm font-medium text-brand"
                  >
                    Edit
                  </Link>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <Stars value={r.rating} />
                  <span className="text-xs text-fg-subtle">
                    {formatDate(r.createdAt)}
                  </span>
                </div>
                {r.comment ? (
                  <p className="mt-2 text-sm text-fg">{r.comment}</p>
                ) : null}
              </Card>
            )
          })}
          {mine.length === 0 ? (
            <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
              You haven't reviewed a kitchen yet.
            </p>
          ) : null}
        </div>
      )}
    </div>
  )
}
