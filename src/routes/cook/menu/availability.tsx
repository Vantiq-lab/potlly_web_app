import { useState } from 'react'
import { createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button, ButtonLink } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Toggle } from '#/components/ui/Field'
import { getCategory } from '#/lib/catalog-constants'
import type { Dish } from '#/lib/catalog'
import { fetchMyDishes } from '#/lib/catalog-server'
import { setAllDishesAvailable, setDishAvailable } from '#/lib/chef-menu-client'
import { formatPrice } from '#/lib/format'

export const Route = createFileRoute('/cook/menu/availability')({
  loader: () => fetchMyDishes(),
  head: () => ({ meta: [{ title: 'Availability | Potlly' }] }),
  component: Availability,
})

const cookRoute = getRouteApi('/cook')

/**
 * Sold-out switching for busy days (mobile cook/menu/availability.tsx). Each
 * switch saves straight away; the bulk buttons update every dish at once.
 */
function Availability() {
  const dishes = Route.useLoaderData()
  const { kitchen } = cookRoute.useLoaderData()
  const router = useRouter()
  const [bulk, setBulk] = useState<boolean | null>(null)

  async function setAll(available: boolean) {
    if (!kitchen) return
    setBulk(available)
    try {
      await setAllDishesAvailable(kitchen.id, available)
      toast.success(
        available ? 'Every dish is on the menu' : 'Every dish marked sold out',
      )
      await router.invalidate()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not update your dishes',
      )
    } finally {
      setBulk(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Availability"
        description="Switch dishes on or off for today. Customers can't order a dish that's switched off. Changes save straight away."
        actions={
          dishes.length ? (
            <>
              <Button
                variant="secondary"
                disabled={bulk !== null}
                onClick={() => void setAll(false)}
              >
                {bulk === false ? 'Updating...' : 'Mark all sold out'}
              </Button>
              <Button
                variant="secondary"
                disabled={bulk !== null}
                onClick={() => void setAll(true)}
              >
                {bulk === true ? 'Updating...' : 'Turn all on'}
              </Button>
            </>
          ) : null
        }
      />
      {dishes.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-fg-muted">
            You haven't added any dishes yet.
          </p>
          <ButtonLink
            to="/cook/menu/$dishId"
            params={{ dishId: 'new' }}
            className="mt-4"
          >
            Add a dish
          </ButtonLink>
        </Card>
      ) : (
        <Card className="divide-y divide-line">
          {dishes.map((d) => (
            <AvailabilityRow key={`${d.id}-${d.available}`} dish={d} />
          ))}
        </Card>
      )}
    </>
  )
}

function AvailabilityRow({ dish }: { dish: Dish }) {
  const router = useRouter()
  const [available, setAvailable] = useState(dish.available)

  async function onChange(next: boolean) {
    setAvailable(next)
    try {
      await setDishAvailable(dish.id, next)
      await router.invalidate()
    } catch (err) {
      setAvailable(!next)
      toast.error(
        err instanceof Error ? err.message : 'Could not update the dish',
      )
    }
  }

  return (
    <div className="px-5 py-4">
      <Toggle
        label={dish.name}
        description={`${dish.options.length ? 'From ' : ''}${formatPrice(dish.price)}, ${getCategory(dish.categorySlug)?.label ?? dish.categorySlug}`}
        checked={available}
        onChange={(v) => void onChange(v)}
      />
    </div>
  )
}
