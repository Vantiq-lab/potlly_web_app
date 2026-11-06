import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { DishCard } from '#/components/store/DishCard'
import { CartSummary } from '#/components/store/CartSummary'
import { getKitchenMenu } from '#/lib/catalog'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/menu')({
  component: Menu,
})

function Menu() {
  const { kitchen: k, dishes } = kitchenRoute.useLoaderData()
  const groups = getKitchenMenu(dishes, k.id)
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-8">
        {groups.map((g) => (
          <section
            key={g.category.slug}
            aria-labelledby={`cat-${g.category.slug}`}
          >
            <h2
              id={`cat-${g.category.slug}`}
              className="mb-3 font-display text-lg font-semibold tracking-tight text-fg"
            >
              {g.category.label}
            </h2>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {g.dishes.map((d) => (
                <DishCard key={d.id} dish={d} kitchen={k} />
              ))}
            </div>
          </section>
        ))}
        {groups.length === 0 ? (
          <p className="text-sm text-fg-muted">
            This kitchen hasn't added dishes yet.
          </p>
        ) : null}
      </div>
      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <CartSummary />
      </aside>
    </div>
  )
}
