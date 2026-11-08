import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { ButtonLink } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import { SegmentTabs } from '#/components/ui/Tabs'
import { CATEGORY_ICONS, FoodThumb } from '#/components/domain'
import { activeDiscount } from '#/lib/catalog'
import { CATEGORIES, getCategory } from '#/lib/catalog-constants'
import { formatPrice } from '#/lib/format'
import { dishesFor, myKitchen } from '#/lib/mock'
import type { Dish } from '#/lib/mock'

/** The sale percent in force for a mock dish, or null. */
function saleOf(d: Dish) {
  return activeDiscount({
    price: d.price,
    discountPercent: d.discountPercent ?? null,
    discountEndsAt: d.discountEndsAt ?? null,
  })
}

export const Route = createFileRoute('/cook/menu/')({
  component: CookMenu,
})

// TODO(data): R/W dishes (owner-only via RLS) through chef-menu-store equivalent.
function CookMenu() {
  const [items, setItems] = useState(dishesFor(myKitchen.id))
  const [category, setCategory] = useState<string>('all')
  const [query, setQuery] = useState('')

  const visible = items.filter(
    (d) =>
      (category === 'all' || d.category === category) &&
      d.name.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <>
      <PageHeader
        title="Dishes"
        description={`${items.length} dishes, ${items.filter((d) => d.available).length} available to order right now.`}
        actions={
          <ButtonLink
            to="/cook/menu/$dishId"
            params={{ dishId: 'new' }}
            icon={<PlusIcon size={16} weight="bold" />}
          >
            Add dish
          </ButtonLink>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <SegmentTabs
          label="Filter by category"
          value={category}
          onChange={setCategory}
          options={[
            { value: 'all', label: 'All', count: items.length },
            ...CATEGORIES.filter((c) =>
              items.some((d) => d.category === c.slug),
            ).map((c) => ({
              value: c.slug,
              label: c.label,
              count: items.filter((d) => d.category === c.slug).length,
            })),
          ]}
        />
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Search dishes</span>
          <MagnifyingGlassIcon
            size={16}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-subtle"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes"
            className="h-9 w-full rounded-control border border-line bg-surface-raised pr-3 pl-9 text-sm placeholder:text-fg-subtle focus:border-brand focus:outline-none"
          />
        </label>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-xs text-fg-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Dish</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 text-right font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Available</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.map((d) => {
              const cat = getCategory(d.category)
              return (
                <tr key={d.id} className="hover:bg-surface-hover">
                  <td className="px-4 py-3">
                    <Link
                      to="/cook/menu/$dishId"
                      params={{ dishId: d.id }}
                      className="flex items-center gap-3"
                    >
                      <FoodThumb
                        label=""
                        tone={myKitchen.tone}
                        icon={CATEGORY_ICONS[d.category]}
                        className="size-10 shrink-0 rounded-lg"
                      />
                      <span className="min-w-0">
                        <span className="block font-medium text-fg">
                          {d.name}
                        </span>
                        <span className="block text-xs text-fg-muted">
                          {d.portion}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{cat?.label ?? d.category}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    <span className="inline-flex items-baseline gap-2">
                      {saleOf(d) != null ? (
                        <span className="rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-semibold text-on-brand">
                          −{saleOf(d)}%
                        </span>
                      ) : null}
                      {formatPrice(d.price)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-fg-muted">
                      <input
                        type="checkbox"
                        checked={d.available}
                        onChange={() =>
                          setItems((list) =>
                            list.map((x) =>
                              x.id === d.id
                                ? { ...x, available: !x.available }
                                : x,
                            ),
                          )
                        }
                        className="size-4 accent-[var(--brand)]"
                      />
                      {d.available ? 'On menu' : 'Sold out'}
                    </label>
                  </td>
                </tr>
              )
            })}
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-fg-muted"
                >
                  No dishes match. Try another category or add a new dish.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Card>
    </>
  )
}
