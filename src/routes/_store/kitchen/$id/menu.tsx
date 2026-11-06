import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { DishCard } from '#/components/store/DishCard'
import { CartSummary } from '#/components/store/CartSummary'
import { CATEGORIES } from '#/lib/catalog-constants'
import { dishesFor } from '#/lib/mock'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/menu')({
  component: Menu,
})

function Menu() {
  const k = kitchenRoute.useLoaderData()
  const menu = dishesFor(k.id)
  const groups = CATEGORIES.map((c) => ({
    ...c,
    dishes: menu.filter((d) => d.category === c.slug),
  })).filter((g) => g.dishes.length)
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-8">
        {groups.map((g) => (
          <section key={g.slug} aria-labelledby={`cat-${g.slug}`}>
            <h2
              id={`cat-${g.slug}`}
              className="mb-3 font-display text-lg font-semibold tracking-tight text-fg"
            >
              {g.label}
            </h2>
            <div className="grid gap-3 xl:grid-cols-2">
              {g.dishes.map((d) => (
                <DishCard key={d.id} dish={d} />
              ))}
            </div>
          </section>
        ))}
      </div>
      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <CartSummary />
      </aside>
    </div>
  )
}
