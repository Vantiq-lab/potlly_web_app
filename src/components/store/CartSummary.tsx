import { Link } from '@tanstack/react-router'
import { HandbagIcon, MinusIcon, PlusIcon } from '@phosphor-icons/react'
import { Card } from '../ui/Card'
import { ButtonLink } from '../ui/Button'
import { cartLineKey } from '#/lib/cart'
import { useCartView } from '#/lib/useCartView'
import { formatPrice } from '#/lib/format'

export function CartSummary({
  showCheckout = true,
  discount = 0,
  promoCode,
}: {
  showCheckout?: boolean
  /** Cents a promo code takes off the food (checkout preview). */
  discount?: number
  promoCode?: string
}) {
  const cart = useCartView()

  if (!cart.lines.length) {
    return (
      <Card className="flex flex-col items-center gap-2 px-5 py-10 text-center">
        <HandbagIcon size={28} weight="light" className="text-fg-subtle" />
        <p className="font-medium text-fg">Your cart is empty</p>
        <p className="text-sm text-fg-muted">
          Add dishes from one kitchen to send an order request.
        </p>
      </Card>
    )
  }

  return (
    <Card className="p-5">
      <p className="text-xs text-fg-muted">Your order from</p>
      {cart.kitchenId ? (
        <Link
          to="/kitchen/$id"
          params={{ id: cart.kitchenId }}
          className="font-display text-lg font-semibold tracking-tight text-fg hover:text-brand"
        >
          {cart.kitchenName ?? 'Kitchen'}
        </Link>
      ) : null}
      <ul className="mt-4 divide-y divide-line">
        {cart.lines.map((l) => (
          <li key={cartLineKey(l)} className="flex items-center gap-3 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-fg">{l.name}</span>
              {l.optionLabel ? (
                <span className="block truncate text-xs text-fg-muted">
                  {l.optionLabel}
                </span>
              ) : null}
              {l.problem === 'choose-size' ? (
                <span className="block text-xs font-medium text-negative">
                  Sizes changed. Remove it and add it again.
                </span>
              ) : l.problem === 'sold-out' ? (
                <span className="block text-xs font-medium text-negative">
                  Sold out. Remove it to continue.
                </span>
              ) : null}
              <span className="flex items-baseline gap-1.5 text-xs tabular-nums">
                <span
                  className={
                    l.regularUnitPrice > l.unitPrice
                      ? 'font-medium text-brand'
                      : 'text-fg-muted'
                  }
                >
                  {formatPrice(l.unitPrice * l.quantity)}
                </span>
                {l.regularUnitPrice > l.unitPrice ? (
                  <span className="text-fg-muted line-through">
                    {formatPrice(l.regularUnitPrice * l.quantity)}
                  </span>
                ) : null}
              </span>
            </span>
            <span className="flex items-center rounded-full border border-line">
              <button
                type="button"
                aria-label={`Remove one ${l.name}`}
                onClick={() =>
                  cart.setQuantity(l.dishId, l.optionId ?? null, l.quantity - 1)
                }
                className="flex size-7 items-center justify-center text-fg-muted hover:text-fg"
              >
                <MinusIcon size={12} />
              </button>
              <span className="w-5 text-center text-sm tabular-nums">
                {l.quantity}
              </span>
              <button
                type="button"
                aria-label={`Add one ${l.name}`}
                onClick={() =>
                  cart.setQuantity(l.dishId, l.optionId ?? null, l.quantity + 1)
                }
                className="flex size-7 items-center justify-center text-fg-muted hover:text-fg"
              >
                <PlusIcon size={12} />
              </button>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-between border-t border-line pt-3 font-semibold text-fg">
        <span>Subtotal</span>
        <span className="tabular-nums">{formatPrice(cart.subtotal)}</span>
      </div>
      {discount > 0 ? (
        <>
          <div className="mt-1.5 flex justify-between text-sm text-positive">
            <span>{promoCode ? `Promo ${promoCode}` : 'Promo'}</span>
            <span className="tabular-nums">-{formatPrice(discount)}</span>
          </div>
          <div className="mt-1.5 flex justify-between font-semibold text-fg">
            <span>Food after promo</span>
            <span className="tabular-nums">
              {formatPrice(cart.subtotal - discount)}
            </span>
          </div>
        </>
      ) : null}
      <p className="mt-1 text-xs text-fg-muted">
        Delivery fee is added at checkout. You pay the kitchen directly.
      </p>
      {showCheckout ? (
        <ButtonLink to="/checkout" className="mt-4 h-11 w-full rounded-full">
          Go to checkout
        </ButtonLink>
      ) : null}
    </Card>
  )
}
