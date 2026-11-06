import { Link } from '@tanstack/react-router'
import { PlusIcon } from '@phosphor-icons/react'
import { CATEGORY_ICONS, FoodThumb, toneFor } from '../domain'
import { useCart } from '#/lib/cart'
import { formatPrice } from '#/lib/format'
import type { Dish, Kitchen } from '#/lib/catalog'

/** Horizontal dish row used on menus and search results. */
export function DishCard({
  dish,
  kitchen,
  showKitchen,
}: {
  dish: Dish
  /** Needed for the cart (one kitchen at a time) and the kitchen name line. */
  kitchen: Pick<Kitchen, 'id' | 'name'>
  showKitchen?: boolean
}) {
  const { add } = useCart()
  const linkProps = {
    to: '/kitchen/$id/dish/$dishId',
    params: { id: dish.kitchenId, dishId: dish.id },
  } as const
  return (
    <div className="flex gap-4 rounded-card border border-line bg-surface-raised p-3 transition-colors hover:border-line-strong">
      <Link {...linkProps} className="shrink-0 overflow-hidden rounded-tile">
        <FoodThumb
          label={dish.name}
          src={dish.imageUrl}
          tone={toneFor(dish.kitchenId)}
          icon={CATEGORY_ICONS[dish.categorySlug]}
          className="size-24"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link {...linkProps} className="font-medium text-fg hover:text-brand">
          {dish.name}
        </Link>
        {showKitchen ? (
          <p className="text-xs text-fg-muted">{kitchen.name}</p>
        ) : null}
        {dish.description ? (
          <p className="mt-1 line-clamp-2 text-sm text-fg-muted">
            {dish.description}
          </p>
        ) : null}
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-sm font-semibold text-fg tabular-nums">
            {formatPrice(dish.price)}
          </span>
          {dish.available ? (
            <button
              type="button"
              onClick={() => add(dish, kitchen)}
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
