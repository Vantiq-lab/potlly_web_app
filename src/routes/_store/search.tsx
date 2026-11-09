import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { SelectField } from '#/components/ui/Field'
import { SegmentTabs } from '#/components/ui/Tabs'
import { DishCard } from '#/components/store/DishCard'
import { KitchenCard } from '#/components/store/KitchenCard'
import {
  CATEGORIES,
  POPULAR_SEARCHES,
  PRICE_BUCKETS,
  RATING_BUCKETS,
  SORT_OPTIONS,
} from '#/lib/catalog-constants'
import type { SearchFilters, SortOption } from '#/lib/catalog-constants'
import { getKitchen, searchDishes, searchKitchens } from '#/lib/catalog'
import { useCatalog } from '#/lib/useCatalog'

interface SearchParams {
  q?: string
  category?: string
  maxPrice?: number
  minRating?: number
  sort?: SortOption
}

const num = (v: unknown) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
  return Number.isFinite(n) && n > 0 ? n : undefined
}

export const Route = createFileRoute('/_store/search')({
  // Filters live in the URL so results can be shared and survive a refresh.
  validateSearch: (s: Record<string, unknown>): SearchParams => ({
    q: typeof s.q === 'string' && s.q ? s.q : undefined,
    category:
      typeof s.category === 'string' &&
      CATEGORIES.some((c) => c.slug === s.category)
        ? s.category
        : undefined,
    maxPrice: num(s.maxPrice),
    minRating: num(s.minRating),
    sort: SORT_OPTIONS.find((o) => o.value === s.sort)?.value,
  }),
  component: Search,
})

// Same client-side search as mobile, over the catalog the /_store layout loaded.
function Search() {
  const params = Route.useSearch()
  const { q = '' } = params
  const navigate = useNavigate({ from: '/search' })
  const { kitchens, dishes } = useCatalog()
  const [tab, setTab] = useState<'dishes' | 'kitchens'>('dishes')

  const filters: SearchFilters = {
    category: params.category,
    maxPrice: params.maxPrice,
    minRating: params.minRating,
    sort: params.sort,
  }
  const dishHits = searchDishes(dishes, kitchens, q, filters)
  const kitchenHits = searchKitchens(kitchens, dishes, q, filters)
  const hasQuery = q.trim().length > 0 || Object.values(filters).some(Boolean)

  const setParam = (patch: Partial<SearchParams>) =>
    void navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })

  return (
    <>
      <PageHeader
        title={q ? `Results for "${q}"` : 'Search'}
        description="Find a dish or a kitchen near you."
      />
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="flex h-fit flex-col gap-4 p-4">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              const value = new FormData(e.currentTarget).get('q')
              setParam({
                q: typeof value === 'string' && value ? value : undefined,
              })
            }}
            className="relative"
          >
            <label htmlFor="q" className="sr-only">
              Search
            </label>
            <MagnifyingGlassIcon
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-subtle"
            />
            <input
              id="q"
              name="q"
              key={q}
              defaultValue={q}
              type="search"
              placeholder="Jollof, suya, egusi..."
              className="h-10 w-full rounded-control border border-line bg-surface pr-3 pl-9 text-sm focus:border-brand focus:outline-none"
            />
          </form>
          <SelectField
            label="Category"
            value={params.category ?? ''}
            onChange={(e) =>
              setParam({ category: e.target.value || undefined })
            }
          >
            <option value="">Any</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Max price"
            value={params.maxPrice ?? ''}
            onChange={(e) => setParam({ maxPrice: num(e.target.value) })}
          >
            <option value="">Any</option>
            {PRICE_BUCKETS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Kitchen rating"
            value={params.minRating ?? ''}
            onChange={(e) => setParam({ minRating: num(e.target.value) })}
          >
            <option value="">Any</option>
            {RATING_BUCKETS.map((r) => (
              <option key={r} value={r}>
                {r}+ stars
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Sort by"
            value={params.sort ?? 'relevance'}
            onChange={(e) =>
              setParam({
                sort: SORT_OPTIONS.find((o) => o.value === e.target.value)
                  ?.value,
              })
            }
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
        </Card>

        <div className="flex flex-col gap-4">
          {!hasQuery ? (
            <div className="flex flex-wrap gap-2" aria-label="Popular searches">
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setParam({ q: term })}
                  className="rounded-full border border-line px-3 py-1.5 text-sm text-fg-muted transition-colors hover:border-brand hover:text-fg"
                >
                  {term}
                </button>
              ))}
            </div>
          ) : null}
          <SegmentTabs
            label="Result type"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'dishes', label: 'Dishes', count: dishHits.length },
              {
                value: 'kitchens',
                label: 'Kitchens',
                count: kitchenHits.length,
              },
            ]}
          />
          {tab === 'dishes' ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {dishHits.map((d) => {
                const k = getKitchen(kitchens, d.kitchenId)
                return k ? (
                  <DishCard key={d.id} dish={d} kitchen={k} showKitchen />
                ) : null
              })}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {kitchenHits.map((k) => (
                <KitchenCard key={k.id} kitchen={k} />
              ))}
            </div>
          )}
          {(tab === 'dishes' ? dishHits : kitchenHits).length === 0 ? (
            <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
              Nothing matches yet. Try a shorter word, like "soup" or "rice", or
              clear a filter.
            </p>
          ) : null}
        </div>
      </div>
    </>
  )
}
