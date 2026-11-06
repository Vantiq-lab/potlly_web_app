import { Link } from '@tanstack/react-router'
import { PlusIcon } from '@phosphor-icons/react'
import { CATEGORY_ICONS, FoodThumb } from '../domain'
import { useCart } from '#/lib/cart'
import { formatPrice } from '#/lib/format'
import { kitchenById } from '#/lib/mock'
import type { Dish } from '#/lib/mock'

/** Horizontal dish row used on menus and search results. */
export function DishCard({
  dish,
  showKitchen,
}: {
  dish: Dish
  showKitchen?: boolean
}) {
  const { add } = useCart()
  const kitchen = kitchenById(dish.kitchenId)
  return (
    <div className="flex gap-4 rounded-card border border-line bg-surface-raised p-3 transition-colors hover:border-line-strong">
      <Link
        to="/kitchen/$id/dish/$dishId"
        params={{ id: dish.kitchenId, dishId: dish.id }}
        className="shrink-0"
      >
        <FoodThumb
          label={dish.name}
          tone={kitchen?.tone}
          icon={CATEGORY_ICONS[dish.category]}
          className="size-24 rounded-tile"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to="/kitchen/$id/dish/$dishId"
          params={{ id: dish.kitchenId, dishId: dish.id }}
          className="font-medium text-fg hover:text-brand"
        >
          {dish.name}
        </Link>
        {showKitchen && kitchen ? (
          <p className="text-xs text-fg-muted">{kitchen.name}</p>
        ) : null}
        <p className="mt-1 line-clamp-2 text-sm text-fg-muted">
          {dish.description}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-sm text-fg">
            <span className="font-semibold tabular-nums">
              {formatPrice(dish.price)}
            </span>
            <span className="text-fg-muted">, {dish.portion}</span>
          </span>
          {dish.available ? (
            <button
              type="button"
              onClick={() => add(dish)}
              aria-label={`Add ${dish.name} to cart`}
              className="flex size-8 items-center justify-center rounded-full bg-brand text-on-brand transition-transform duration-200 hover:bg-brand-strong active:scale-95"
            >
              <PlusIcon size={15} weight="bold" />
            </button>
          ) : (
            <span className="text-xs font-medium text-fg-subtle">Sold out</span>
          )}
        </div>
      </div>
    </div>
  )
}
