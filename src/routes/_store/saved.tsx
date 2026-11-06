import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { SegmentTabs } from '#/components/ui/Tabs'
import { KitchenCard } from '#/components/store/KitchenCard'
import { DishCard } from '#/components/store/DishCard'
import { dishes, kitchens } from '#/lib/mock'

export const Route = createFileRoute('/_store/saved')({
  component: Saved,
})

// TODO(data): device-local favourites (localStorage, like mobile's favorites-store); no table yet.
function Saved() {
  const [tab, setTab] = useState<'kitchens' | 'dishes'>('kitchens')
  return (
    <>
      <PageHeader title="Saved" description="Saved on this browser only." />
      <div className="mb-4">
        <SegmentTabs
          label="Saved items"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'kitchens', label: 'Kitchens', count: 2 },
            { value: 'dishes', label: 'Dishes', count: 3 },
          ]}
        />
      </div>
      {tab === 'kitchens' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kitchens.slice(1, 3).map((k) => (
            <KitchenCard key={k.id} kitchen={k} />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {[dishes[0], dishes[5], dishes[11]].map((d) => (
            <DishCard key={d.id} dish={d} showKitchen />
          ))}
        </div>
      )}
    </>
  )
}
