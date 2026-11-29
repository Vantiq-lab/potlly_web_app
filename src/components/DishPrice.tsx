import { activeDiscount, dishPrice, quotedOptions } from '#/lib/catalog'
import type { Dish } from '#/lib/catalog'
import { formatPrice } from '#/lib/format'
import { cx } from '#/lib/cx'

type Priced = Pick<Dish, 'price' | 'discountPercent' | 'discountEndsAt'> &
  Partial<Pick<Dish, 'options'>>

/**
 * A dish's price as a customer sees it: the sale price in brand red, then the
 * struck-through regular price while a discount is running. Without a
 * discount it's the plain price in the normal text colour. A dish whose sizes
 * in stock cost different amounts reads "From $25.00" (`price` is the
 * cheapest of them).
 */
export function DishPrice({
  dish,
  quantity = 1,
  className,
  wasClassName,
}: {
  dish: Priced
  quantity?: number
  className?: string
  wasClassName?: string
}) {
  const discounted = activeDiscount(dish) != null
  const quoted = quotedOptions(dish.options ?? [])
  const ranged = new Set(quoted.map((o) => o.price)).size > 1
  return (
    <span className="inline-flex items-baseline gap-1.5 tabular-nums">
      <span
        className={cx(
          'font-semibold',
          discounted ? 'text-brand' : 'text-fg',
          className,
        )}
      >
        {ranged ? 'From ' : ''}
        {formatPrice(dishPrice(dish) * quantity)}
      </span>
      {discounted ? (
        <span
          className={cx('text-xs text-fg-muted line-through', wasClassName)}
        >
          {formatPrice(dish.price * quantity)}
        </span>
      ) : null}
    </span>
  )
}

/** "−20%" pill, rendered only while the dish's discount is in force. */
export function DiscountBadge({
  dish,
  className,
}: {
  dish: Priced
  className?: string
}) {
  const percent = activeDiscount(dish)
  if (percent == null) return null
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-on-brand tabular-nums',
        className,
      )}
    >
      −{percent}%
    </span>
  )
}
