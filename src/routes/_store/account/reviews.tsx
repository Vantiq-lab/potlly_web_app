import { Link, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Stars } from '#/components/domain'
import { kitchenById, reviews } from '#/lib/mock'
import { requireSession } from '#/lib/session'

export const Route = createFileRoute('/_store/account/reviews')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: () => {
    const mine = reviews.filter((r) => r.isMine)
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="Your reviews"
          description="Only you can see that these are yours."
        />
        <div className="flex flex-col gap-3">
          {mine.map((r) => {
            const k = kitchenById(r.kitchenId)
            return (
              <Card key={r.id} className="p-5">
                <div className="flex items-center justify-between">
                  <Link
                    to="/kitchen/$id"
                    params={{ id: r.kitchenId }}
                    className="font-medium text-fg hover:text-brand"
                  >
                    {k?.name}
                  </Link>
                  <Link
                    to="/kitchen/$id/review"
                    params={{ id: r.kitchenId }}
                    className="text-sm font-medium text-brand"
                  >
                    Edit
                  </Link>
                </div>
                <div className="mt-2">
                  <Stars value={r.rating} />
                </div>
                <p className="mt-2 text-sm text-fg">{r.body}</p>
              </Card>
            )
          })}
        </div>
      </div>
    )
  },
})
