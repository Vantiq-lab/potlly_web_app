import { Link, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Stars, formatDate } from '#/components/domain'
import { getKitchen } from '#/lib/catalog'
import { fetchMyReviews } from '#/lib/catalog-server'
import { requireSession } from '#/lib/session'
import { useCatalog } from '#/lib/useCatalog'

export const Route = createFileRoute('/_store/account/reviews')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: () => fetchMyReviews(),
  component: MyReviews,
})

function MyReviews() {
  const mine = Route.useLoaderData()
  const { kitchens } = useCatalog()
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Your reviews"
        description="Only you can see that these are yours."
      />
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
    </div>
  )
}
