import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Toggle } from '#/components/ui/Field'
import { formatPrice } from '#/lib/format'
import { dishesFor, myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/menu/availability')({
  component: Availability,
})

/** Bulk sold-out switching for busy days. */
function Availability() {
  const [items, setItems] = useState(dishesFor(myKitchen.id))
  const setAll = (available: boolean) =>
    setItems((l) => l.map((d) => ({ ...d, available })))

  return (
    <>
      <PageHeader
        title="Availability"
        description="Switch dishes on or off for today. Customers can't order a dish that's switched off."
        actions={
          <>
            <Button variant="secondary" onClick={() => setAll(false)}>
              Mark all sold out
            </Button>
            <Button variant="secondary" onClick={() => setAll(true)}>
              Turn all on
            </Button>
            <Button>Save changes</Button>
          </>
        }
      />
      <Card className="divide-y divide-line">
        {items.map((d) => (
          <div key={d.id} className="px-5 py-4">
            <Toggle
              label={d.name}
              description={`${formatPrice(d.price)}, ${d.portion}`}
              checked={d.available}
              onChange={(v) =>
                setItems((l) =>
                  l.map((x) => (x.id === d.id ? { ...x, available: v } : x)),
                )
              }
            />
          </div>
        ))}
      </Card>
    </>
  )
}
