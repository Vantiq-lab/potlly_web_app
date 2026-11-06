import { Link } from '@tanstack/react-router'
import { HandbagIcon, MinusIcon, PlusIcon } from '@phosphor-icons/react'
import { Card } from '../ui/Card'
import { ButtonLink } from '../ui/Button'
import { useCart } from '#/lib/cart'
import { formatPrice } from '#/lib/format'
import { kitchenById } from '#/lib/mock'

export function CartSummary({
  showCheckout = true,
}: {
  showCheckout?: boolean
}) {
  const cart = useCart()
  const kitchen = cart.kitchenId ? kitchenById(cart.kitchenId) : undefined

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
      {kitchen ? (
        <Link
          to="/kitchen/$id"
          params={{ id: kitchen.id }}
          className="font-display text-lg font-semibold tracking-tight text-fg hover:text-brand"
        >
          {kitchen.name}
        </Link>
      ) : null}
      <ul className="mt-4 divide-y divide-line">
        {cart.lines.map((l) => (
          <li key={l.dishId} className="flex items-center gap-3 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-fg">{l.name}</span>
              <span className="block text-xs text-fg-muted tabular-nums">
                {formatPrice(l.unitPrice * l.quantity)}
              </span>
            </span>
            <span className="flex items-center rounded-full border border-line">
              <button
                type="button"
                aria-label={`Remove one ${l.name}`}
                onClick={() => cart.setQuantity(l.dishId, l.quantity - 1)}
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
                onClick={() => cart.setQuantity(l.dishId, l.quantity + 1)}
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
