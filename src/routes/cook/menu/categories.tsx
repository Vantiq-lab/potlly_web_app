import { Link, createFileRoute } from '@tanstack/react-router'
import { CaretRightIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { CATEGORY_ICONS } from '#/components/domain'
import { CATEGORIES } from '#/lib/catalog-constants'
import { formatPrice } from '#/lib/format'
import { fetchMyDishes } from '#/lib/catalog-server'

export const Route = createFileRoute('/cook/menu/categories')({
  loader: () => fetchMyDishes(),
  head: () => ({ meta: [{ title: 'Categories | Potlly' }] }),
  component: MenuCategories,
})

/** Categories are a shared taxonomy (categories table); chefs assign dishes, they can't create categories. */
function MenuCategories() {
  const mine = Route.useLoaderData()
  return (
    <>
      <PageHeader
        title="Categories"
        description="Potlly uses one set of categories so customers can browse across kitchens. Assign each dish to the closest fit."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {CATEGORIES.map((c) => {
          const Icon = CATEGORY_ICONS[c.slug]
          const inCat = mine.filter((d) => d.categorySlug === c.slug)
          return (
            <Card key={c.slug} className="flex flex-col p-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-tile bg-brand-soft text-brand">
                  <Icon size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-medium text-fg">{c.label}</h2>
                  <p className="text-xs text-fg-muted">
                    {inCat.length} {inCat.length === 1 ? 'dish' : 'dishes'}
                  </p>
                </div>
              </div>
              <ul className="mt-3 flex flex-1 flex-col divide-y divide-line border-t border-line">
                {inCat.map((d) => (
                  <li key={d.id}>
                    <Link
                      to="/cook/menu/$dishId"
                      params={{ dishId: d.id }}
                      className="flex items-center gap-2 py-2 text-sm text-fg hover:text-brand"
                    >
                      <span className="flex-1 truncate">{d.name}</span>
                      <span className="text-fg-muted tabular-nums">
                        {d.options.length ? 'From ' : ''}
                        {formatPrice(d.price)}
                      </span>
                      <CaretRightIcon size={12} className="text-fg-subtle" />
                    </Link>
                  </li>
                ))}
                {inCat.length === 0 ? (
                  <li className="py-3 text-sm text-fg-subtle">
                    No dishes in this category.
                  </li>
                ) : null}
              </ul>
            </Card>
          )
        })}
      </div>
    </>
  )
}
