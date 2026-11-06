import { Link, createFileRoute, getRouteApi } from '@tanstack/react-router'
import { Section } from '#/components/ui/Card'
import { DishCard } from '#/components/store/DishCard'
import { Stars } from '#/components/domain'
import { dishesFor, reviews } from '#/lib/mock'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/')({
  component: Overview,
})

function Overview() {
  const k = kitchenRoute.useLoaderData()
  const menu = dishesFor(k.id)
  const top = reviews
    .filter((r) => r.kitchenId === k.id && r.rating >= 4)
    .slice(0, 2)
  return (
    <div className="flex flex-col gap-10">
      <Section
        title="Popular dishes"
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
        <div className="grid gap-3 lg:grid-cols-2">
          {menu.slice(0, 4).map((d) => (
            <DishCard key={d.id} dish={d} />
          ))}
        </div>
      </Section>
      {top.length ? (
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
            {top.map((r) => (
              <blockquote
                key={r.id}
                className="rounded-card border border-line bg-surface-raised p-5"
              >
                <Stars value={r.rating} />
                <p className="mt-3 text-fg">{r.body}</p>
              </blockquote>
            ))}
          </div>
        </Section>
      ) : null}
    </div>
  )
}
