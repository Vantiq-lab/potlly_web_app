import { Link } from '@tanstack/react-router'
import { ClockIcon, PlusIcon } from '@phosphor-icons/react'
import { CATEGORY_ICONS, FoodThumb, Rating, toneFor } from '../domain'
import { DiscountBadge, DishPrice } from '../DishPrice'
import { SaveButton } from './SaveButton'
import { useCart } from '#/lib/cart'
import { hasOptions, isDishAvailable } from '#/lib/catalog'
import type { Dish, Kitchen } from '#/lib/catalog'

/** Vertical dish card (image, name, kitchen, ETA, rating) used on menus and search results. */
export function DishCard({
  dish,
  kitchen,
  showKitchen,
}: {
  dish: Dish
  /** Needed for the cart (one kitchen at a time) and the kitchen name line. */
  kitchen: Pick<
    Kitchen,
    'id' | 'name' | 'deliveryEta' | 'rating' | 'ratingCount'
  >
  showKitchen?: boolean
}) {
  const { add } = useCart()
  const linkProps = {
    to: '/kitchen/$id/dish/$dishId',
    params: { id: dish.kitchenId, dishId: dish.id },
  } as const
  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-surface-raised p-2 sm:gap-3 sm:p-3 transition-colors hover:border-line-strong">
      <div className="relative">
        <Link
          {...linkProps}
          className="relative block overflow-hidden rounded-tile"
        >
          <DiscountBadge dish={dish} className="absolute top-2 left-2 z-10" />
          <FoodThumb
            label={dish.name}
            src={dish.imageUrl}
            tone={toneFor(dish.kitchenId)}
            icon={CATEGORY_ICONS[dish.categorySlug]}
            className="aspect-[4/3] w-full"
          />
        </Link>
        <SaveButton
          kind="dish"
          id={dish.id}
          name={dish.name}
          className="absolute top-1.5 right-1.5 bg-black/45 !text-white backdrop-blur-sm"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          {...linkProps}
          className="truncate font-medium text-fg hover:text-brand"
        >
          {dish.name}
        </Link>
        {showKitchen ? (
          <p className="truncate text-xs text-fg-muted">{kitchen.name}</p>
        ) : null}
        {/* Description hidden for now (kept for easy restore):
        {dish.description ? (
          <p className="mt-1 line-clamp-2 text-sm text-fg-muted">
            {dish.description}
          </p>
        ) : null} */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-fg-muted">
          {kitchen.deliveryEta ? (
            <span className="inline-flex items-center gap-1">
              <ClockIcon size={13} />
              {kitchen.deliveryEta}
            </span>
          ) : null}
          {kitchen.ratingCount > 0 ? (
            <Rating
              value={kitchen.rating}
              count={kitchen.ratingCount}
              className="text-xs"
            />
          ) : null}
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <DishPrice dish={dish} className="text-sm" />
          {!isDishAvailable(dish) ? (
            <span className="text-xs font-medium text-fg-subtle">Sold out</span>
          ) : hasOptions(dish) ? (
            // A sized dish can't be added in one tap: pick the size on its page.
            <Link
              {...linkProps}
              aria-label={`Choose a size for ${dish.name}`}
              className="flex h-8 items-center gap-1 rounded-full bg-brand px-3 text-xs font-semibold text-on-brand transition-transform duration-200 hover:bg-brand-strong active:scale-95"
            >
              Choose
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => add(dish, kitchen)}
              aria-label={`Add ${dish.name} to cart`}
              className="flex size-8 items-center justify-center rounded-full bg-brand text-on-brand transition-transform duration-200 hover:bg-brand-strong active:scale-95"
            >
              <PlusIcon size={15} weight="bold" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
