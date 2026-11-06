import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { SelectField } from '#/components/ui/Field'
import { SegmentTabs } from '#/components/ui/Tabs'
import { DishCard } from '#/components/store/DishCard'
import { KitchenCard } from '#/components/store/KitchenCard'
import { AREAS, CATEGORIES, areaLabel } from '#/lib/catalog-constants'
import { dishes, kitchens } from '#/lib/mock'

export const Route = createFileRoute('/_store/search')({
  validateSearch: (s: Record<string, unknown>): { q?: string } => ({
    q: typeof s.q === 'string' && s.q ? s.q : undefined,
  }),
  component: Search,
})

// TODO(data): filter client-side over the loaded catalog with lib/catalog.ts (port from mobile).
function Search() {
  const { q = '' } = Route.useSearch()
  const navigate = useNavigate({ from: '/search' })
  const [tab, setTab] = useState<'dishes' | 'kitchens'>('dishes')
  const needle = q.toLowerCase()
  const dishHits = dishes.filter(
    (d) =>
      d.name.toLowerCase().includes(needle) ||
      d.description.toLowerCase().includes(needle),
  )
  const kitchenHits = kitchens.filter(
    (k) =>
      k.name.toLowerCase().includes(needle) ||
      k.tagline.toLowerCase().includes(needle),
  )

  return (
    <>
      <PageHeader
        title={q ? `Results for "${q}"` : 'Search'}
        description="Find a dish or a kitchen in your city."
      />
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="flex h-fit flex-col gap-4 p-4">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              const value = new FormData(e.currentTarget).get('q')
              void navigate({
                search: { q: typeof value === 'string' ? value : undefined },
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
              defaultValue={q}
              type="search"
              placeholder="Search"
              className="h-10 w-full rounded-control border border-line bg-surface pr-3 pl-9 text-sm focus:border-brand focus:outline-none"
            />
          </form>
          <SelectField label="City" defaultValue="Toronto, ON">
            {AREAS.map((a) => (
              <option key={a.id}>{areaLabel(a)}</option>
            ))}
          </SelectField>
          <SelectField label="Category" defaultValue="">
            <option value="">Any</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </SelectField>
          <SelectField label="Max price" defaultValue="">
            <option value="">Any</option>
            <option value="1000">Under $10</option>
            <option value="2000">Under $20</option>
            <option value="3000">Under $30</option>
          </SelectField>
          <SelectField label="Fulfilment" defaultValue="">
            <option value="">Delivery or pickup</option>
            <option value="delivery">Delivery</option>
            <option value="pickup">Pickup</option>
          </SelectField>
        </Card>
        <div className="flex flex-col gap-4">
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
            <div className="grid gap-3 xl:grid-cols-2">
              {dishHits.map((d) => (
                <DishCard key={d.id} dish={d} showKitchen />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {kitchenHits.map((k) => (
                <KitchenCard key={k.id} kitchen={k} />
              ))}
            </div>
          )}
          {(tab === 'dishes' ? dishHits : kitchenHits).length === 0 ? (
            <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
              Nothing matches yet. Try a shorter word, like "soup" or "rice".
            </p>
          ) : null}
        </div>
      </div>
    </>
  )
}
