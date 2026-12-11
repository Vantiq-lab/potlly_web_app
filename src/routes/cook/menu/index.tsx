import { useState } from 'react'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { ButtonLink } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import { SegmentTabs } from '#/components/ui/Tabs'
import { CATEGORY_ICONS, FoodThumb, toneFor } from '#/components/domain'
import { DiscountBadge, DishPrice } from '#/components/DishPrice'
import type { Dish } from '#/lib/catalog'
import { CATEGORIES, getCategory } from '#/lib/catalog-constants'
import { fetchMyDishes } from '#/lib/catalog-server'
import { setDishAvailable } from '#/lib/chef-menu-client'

export const Route = createFileRoute('/cook/menu/')({
  loader: () => fetchMyDishes(),
  head: () => ({ meta: [{ title: 'Dishes | Potlly' }] }),
  component: CookMenu,
})

/** The chef's real menu (mobile's cook Menu tab). */
function CookMenu() {
  const dishes = Route.useLoaderData()
  const [category, setCategory] = useState<string>('all')
  const [query, setQuery] = useState('')

  const visible = dishes.filter(
    (d) =>
      (category === 'all' || d.categorySlug === category) &&
      d.name.toLowerCase().includes(query.toLowerCase()),
  )
  const available = dishes.filter((d) => d.available).length

  return (
    <>
      <PageHeader
        title="Dishes"
        description={
          dishes.length
            ? `${dishes.length} ${dishes.length === 1 ? 'dish' : 'dishes'}, ${available} available to order right now.`
            : 'Add the dishes customers can order from your kitchen.'
        }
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

      {dishes.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-medium text-fg">Your menu is empty</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-fg-muted">
            Add your first dish with a photo and a price. Customers can order it
            as soon as it's saved.
          </p>
          <ButtonLink
            to="/cook/menu/$dishId"
            params={{ dishId: 'new' }}
            className="mt-4"
            icon={<PlusIcon size={16} weight="bold" />}
          >
            Add your first dish
          </ButtonLink>
        </Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <SegmentTabs
              label="Filter by category"
              value={category}
              onChange={setCategory}
              options={[
                { value: 'all', label: 'All', count: dishes.length },
                ...CATEGORIES.filter((c) =>
                  dishes.some((d) => d.categorySlug === c.slug),
                ).map((c) => ({
                  value: c.slug,
                  label: c.label,
                  count: dishes.filter((d) => d.categorySlug === c.slug).length,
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
                {visible.map((d) => (
                  <DishRow key={d.id} dish={d} />
                ))}
                {visible.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-10 text-center text-fg-muted"
                    >
                      No dishes match. Try another category or search.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </>
  )
}

function DishRow({ dish: d }: { dish: Dish }) {
  const router = useRouter()
  // Optimistic, rolled back on error (mobile's setAvailable).
  const [available, setAvailable] = useState(d.available)
  const [busy, setBusy] = useState(false)
  const cat = getCategory(d.categorySlug)

  async function toggle() {
    const next = !available
    setAvailable(next)
    setBusy(true)
    try {
      await setDishAvailable(d.id, next)
      await router.invalidate()
    } catch (err) {
      setAvailable(!next)
      toast.error(
        err instanceof Error ? err.message : 'Could not update the dish',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr className="hover:bg-surface-hover">
      <td className="px-4 py-3">
        <Link
          to="/cook/menu/$dishId"
          params={{ dishId: d.id }}
          className="flex items-center gap-3"
        >
          <FoodThumb
            label=""
            src={d.imageUrl}
            tone={toneFor(d.id)}
            icon={CATEGORY_ICONS[d.categorySlug]}
            className="size-10 shrink-0 rounded-lg"
          />
          <span className="min-w-0">
            <span className="block font-medium text-fg">{d.name}</span>
            {d.options.length ? (
              <span className="block text-xs text-fg-muted">
                {d.options.length} sizes
              </span>
            ) : null}
          </span>
        </Link>
      </td>
      <td className="px-4 py-3">
        <Badge>{cat?.label ?? d.categorySlug}</Badge>
      </td>
      <td className="px-4 py-3 text-right font-medium tabular-nums">
        <span className="inline-flex items-baseline justify-end gap-2">
          <DiscountBadge dish={d} />
          <DishPrice dish={d} />
        </span>
      </td>
      <td className="px-4 py-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-fg-muted">
          <input
            type="checkbox"
            checked={available}
            disabled={busy}
            onChange={() => void toggle()}
            className="size-4 accent-[var(--brand)]"
          />
          {available ? 'On menu' : 'Sold out'}
        </label>
      </td>
    </tr>
  )
}
