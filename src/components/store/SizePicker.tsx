import { activeDiscount, optionPrice } from '#/lib/catalog'
import type { Dish } from '#/lib/catalog'
import { cx } from '#/lib/cx'
import { formatPrice } from '#/lib/format'

/**
 * The dish page's pick-one size list (mobile: `SizePicker`): label, price
 * (sale + regular) and sold-out rows. Styled like `ChoiceGroup`.
 */
export function SizePicker({
  dish,
  value,
  onChange,
}: {
  dish: Dish
  value: string | null
  onChange: (optionId: string) => void
}) {
  const discounted = activeDiscount(dish) != null
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 flex w-full items-baseline justify-between text-[13px] font-medium text-fg">
        <span>{dish.optionsTitle}</span>
        <span className="text-xs font-normal text-fg-muted">Choose 1</span>
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {dish.options.map((o) => {
          const selected = o.id === value
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!o.available}
              onClick={() => onChange(o.id)}
              className={cx(
                'flex items-baseline justify-between gap-3 rounded-tile border px-3.5 py-3 text-left transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50',
                selected
                  ? 'border-brand bg-brand-soft'
                  : 'border-line bg-surface hover:border-line-strong',
              )}
            >
              <span className="text-sm font-semibold text-fg">{o.label}</span>
              {o.available ? (
                <span className="inline-flex items-baseline gap-1.5 text-sm tabular-nums">
                  <span
                    className={cx(
                      'font-semibold',
                      discounted ? 'text-brand' : 'text-fg',
                    )}
                  >
                    {formatPrice(optionPrice(dish, o))}
                  </span>
                  {discounted ? (
                    <span className="text-xs text-fg-muted line-through">
                      {formatPrice(o.price)}
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="text-xs text-fg-muted">Sold out</span>
              )}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
