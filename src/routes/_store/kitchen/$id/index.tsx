import { Link, createFileRoute, getRouteApi } from '@tanstack/react-router'
import { Section } from '#/components/ui/Card'
import { DishCard } from '#/components/store/DishCard'
import { Stars } from '#/components/domain'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/')({
  component: Overview,
})

function Overview() {
  const { kitchen: k, dishes, reviews } = kitchenRoute.useLoaderData()
  const available = dishes.filter((d) => d.available)
  const praise = reviews.filter((r) => r.rating >= 4 && r.comment).slice(0, 2)
  return (
    <div className="flex flex-col gap-10">
      {k.about ? (
        <Section title="About">
          <p className="max-w-prose leading-relaxed whitespace-pre-line text-fg-muted">
            {k.about}
          </p>
        </Section>
      ) : null}
      {k.galleryUrls.length ? (
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {k.galleryUrls.map((url, i) => (
            <img
              key={url}
              src={url}
              alt={`${k.name} photo ${i + 1}`}
              loading="lazy"
              className="aspect-4/3 h-40 shrink-0 rounded-tile bg-surface-hover object-cover"
            />
          ))}
        </div>
      ) : null}
      <Section
        title="On the menu"
        actions={
          <Link
            to="/kitchen/$id/menu"
            params={{ id: k.id }}
            className="text-sm font-medium text-brand"
          >
            Full menu
          </Link>
        }
      >
        {available.length ? (
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            {available.slice(0, 4).map((d) => (
              <DishCard key={d.id} dish={d} kitchen={k} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-fg-muted">
            Nothing is available to order right now.
          </p>
        )}
      </Section>
      {praise.length ? (
        <Section
          title="What customers say"
          actions={
            <Link
              to="/kitchen/$id/reviews"
              params={{ id: k.id }}
              className="text-sm font-medium text-brand"
            >
              All reviews
            </Link>
          }
        >
          <div className="grid gap-3 md:grid-cols-2">
            {praise.map((r) => (
              <blockquote
                key={r.id}
                className="rounded-card border border-line bg-surface-raised p-5"
              >
                <Stars value={r.rating} />
                <p className="mt-3 text-fg">{r.comment}</p>
              </blockquote>
            ))}
          </div>
        </Section>
      ) : null}
    </div>
  )
}
