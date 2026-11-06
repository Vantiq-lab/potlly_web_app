import { useState } from 'react'
import {
  Link,
  createFileRoute,
  getRouteApi,
  notFound,
} from '@tanstack/react-router'
import { MinusIcon, PlusIcon } from '@phosphor-icons/react'
import { Button } from '#/components/ui/Button'
import { Badge } from '#/components/ui/Badge'
import { CATEGORY_ICONS, FoodThumb } from '#/components/domain'
import { useCart } from '#/lib/cart'
import { getCategory } from '#/lib/catalog-constants'
import { formatPrice } from '#/lib/format'
import { dishes } from '#/lib/mock'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

export const Route = createFileRoute('/_store/kitchen/$id/dish/$dishId')({
  loader: ({ params }) => {
    const dish = dishes.find(
      (d) => d.id === params.dishId && d.kitchenId === params.id,
    )
    if (!dish) throw notFound()
    return dish
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} | Potlly` },
          { property: 'og:title', content: loaderData.name },
          {
            property: 'og:description',
            content: `${loaderData.description} ${formatPrice(loaderData.price)} on Potlly.`,
          },
        ]
      : [],
  }),
  component: DishPage,
})

function DishPage() {
  const dish = Route.useLoaderData()
  const k = kitchenRoute.useLoaderData()
  const { add, kitchenId } = useCart()
  const [qty, setQty] = useState(1)
  const replacing = kitchenId !== null && kitchenId !== dish.kitchenId

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <FoodThumb
        label={dish.name}
        tone={k.tone}
        icon={CATEGORY_ICONS[dish.category]}
        className="aspect-square rounded-[1.25rem]"
      />
      <div className="flex flex-col">
        <Badge className="self-start">
          {getCategory(dish.category)?.label}
        </Badge>
        <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-fg">
          {dish.name}
        </h2>
        <p className="mt-1 text-fg-muted">{dish.portion}</p>
        <p className="mt-4 max-w-prose text-fg">{dish.description}</p>
        <p className="mt-6 font-display text-3xl font-semibold text-fg tabular-nums">
          {formatPrice(dish.price * qty)}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-full border border-line">
            <button
              type="button"
              aria-label="Fewer"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="flex size-10 items-center justify-center text-fg-muted hover:text-fg"
            >
              <MinusIcon size={15} />
            </button>
            <span
              className="w-8 text-center font-semibold tabular-nums"
              aria-live="polite"
            >
              {qty}
            </span>
            <button
              type="button"
              aria-label="More"
              onClick={() => setQty((q) => q + 1)}
              className="flex size-10 items-center justify-center text-fg-muted hover:text-fg"
            >
              <PlusIcon size={15} />
            </button>
          </div>
          <Button
            disabled={!dish.available}
            onClick={() => add(dish, qty)}
            className="h-11 rounded-full px-6"
          >
            {dish.available ? 'Add to cart' : 'Sold out today'}
          </Button>
        </div>
        {replacing ? (
          <p className="mt-3 text-sm text-warning">
            Your cart has dishes from another kitchen. Adding this starts a new
            cart.
          </p>
        ) : null}
        <Link
          to="/kitchen/$id/menu"
          params={{ id: k.id }}
          className="mt-8 text-sm font-medium text-brand"
        >
          Back to {k.name}'s menu
        </Link>
      </div>
    </div>
  )
}
