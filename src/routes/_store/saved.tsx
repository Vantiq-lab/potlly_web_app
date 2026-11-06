import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { HeartIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { SegmentTabs } from '#/components/ui/Tabs'
import { KitchenCard } from '#/components/store/KitchenCard'
import { DishCard } from '#/components/store/DishCard'
import { getKitchen } from '#/lib/catalog'
import { useFavorites } from '#/lib/favorites'
import { useCatalog } from '#/lib/useCatalog'

export const Route = createFileRoute('/_store/saved')({
  component: Saved,
})

// Device-local favourites (lib/favorites.ts); ids no longer in the catalog are skipped.
function Saved() {
  const { kitchens, dishes } = useCatalog()
  const { kitchenIds, dishIds } = useFavorites()
  const [tab, setTab] = useState<'kitchens' | 'dishes'>('kitchens')
  const savedKitchens = kitchenIds.flatMap((id) => {
    const k = getKitchen(kitchens, id)
    return k ? [k] : []
  })
  const savedDishes = dishIds.flatMap((id) => {
    const d = dishes.find((x) => x.id === id)
    const k = d && getKitchen(kitchens, d.kitchenId)
    return d && k ? [{ dish: d, kitchen: k }] : []
  })
  const empty =
    tab === 'kitchens' ? savedKitchens.length === 0 : savedDishes.length === 0

  return (
    <>
      <PageHeader title="Saved" description="Saved on this browser only." />
      <div className="mb-4">
        <SegmentTabs
          label="Saved items"
          value={tab}
          onChange={setTab}
          options={[
            {
              value: 'kitchens',
              label: 'Kitchens',
              count: savedKitchens.length,
            },
            { value: 'dishes', label: 'Dishes', count: savedDishes.length },
          ]}
        />
      </div>
      {empty ? (
        <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-line px-4 py-14 text-center">
          <HeartIcon size={28} weight="light" className="text-fg-subtle" />
          <p className="font-medium text-fg">Nothing saved yet</p>
          <p className="max-w-sm text-sm text-fg-muted">
            Tap the heart on a kitchen or dish to keep it here.{' '}
            <Link to="/search" className="font-medium text-brand">
              Find something good
            </Link>
          </p>
        </div>
      ) : tab === 'kitchens' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {savedKitchens.map((k) => (
            <KitchenCard key={k.id} kitchen={k} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {savedDishes.map(({ dish, kitchen }) => (
            <DishCard key={dish.id} dish={dish} kitchen={kitchen} showKitchen />
          ))}
        </div>
      )}
    </>
  )
}
