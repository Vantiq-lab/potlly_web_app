import { useMemo } from 'react'
import { useCart } from './cart'
import type { PricedCartLine } from './cart'
import { dishPrice } from './catalog'
import { useCatalog } from './useCatalog'

/** A cart line priced from the live catalog (mobile's `useCart` entry). */
export interface CartViewLine extends PricedCartLine {
  /** False when the dish is gone from the menu or marked sold out. */
  available: boolean
}

/**
 * The cart as the customer should see it: each line is resolved against the
 * current catalog, so a chef's price or sale change shows up right away
 * instead of the figure saved when the item was added. Mirrors mobile's
 * `useCart`. A line whose dish has gone or is unavailable counts as sold out
 * and stays out of the subtotal. The saved line only supplies the price shown
 * for such a line. `place_order` still re-prices on the server.
 */
export function useCartView() {
  const cart = useCart()
  const { dishes } = useCatalog()

  return useMemo(() => {
    const lines = cart.lines.map((l): CartViewLine => {
      const dish = dishes.find((d) => d.id === l.dishId)
      if (!dish) return { ...l, available: false }
      return {
        ...l,
        name: dish.name,
        unitPrice: dishPrice(dish),
        regularUnitPrice: dish.price,
        available: dish.available,
      }
    })
    const soldOut = lines.filter((l) => !l.available)
    return {
      ...cart,
      lines,
      soldOut,
      subtotal: lines.reduce(
        (n, l) => (l.available ? n + l.quantity * l.unitPrice : n),
        0,
      ),
    }
  }, [cart, dishes])
}
