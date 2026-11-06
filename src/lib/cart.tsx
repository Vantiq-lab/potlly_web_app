import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { Dish } from './mock'

/**
 * One-kitchen cart, persisted in localStorage (mobile: cart-store, persisted with
 * AsyncStorage under `potlly.cart`). Adding a dish from another kitchen replaces the cart.
 */
export interface CartLine {
  dishId: string
  name: string
  unitPrice: number
  quantity: number
}

interface CartState {
  kitchenId: string | null
  lines: CartLine[]
}

interface CartApi extends CartState {
  count: number
  subtotal: number
  add: (dish: Dish, quantity?: number) => void
  setQuantity: (dishId: string, quantity: number) => void
  clear: () => void
}

const STORAGE_KEY = 'potlly.cart'
const empty: CartState = { kitchenId: null, lines: [] }

const CartContext = createContext<CartApi | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CartState>(empty)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) setState(JSON.parse(raw) as CartState)
    } catch {
      // Storage unavailable or corrupt: start empty.
    }
  }, [])

  const persist = useCallback((next: CartState) => {
    setState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore: cart still works for this tab.
    }
  }, [])

  const add = useCallback(
    (dish: Dish, quantity = 1) => {
      const base =
        state.kitchenId === dish.kitchenId
          ? state
          : { kitchenId: dish.kitchenId, lines: [] }
      const existing = base.lines.find((l) => l.dishId === dish.id)
      const lines = existing
        ? base.lines.map((l) =>
            l.dishId === dish.id
              ? { ...l, quantity: l.quantity + quantity }
              : l,
          )
        : [
            ...base.lines,
            {
              dishId: dish.id,
              name: dish.name,
              unitPrice: dish.price,
              quantity,
            },
          ]
      persist({ kitchenId: dish.kitchenId, lines })
    },
    [state, persist],
  )

  const setQuantity = useCallback(
    (dishId: string, quantity: number) => {
      const lines = state.lines
        .map((l) => (l.dishId === dishId ? { ...l, quantity } : l))
        .filter((l) => l.quantity > 0)
      persist(lines.length ? { ...state, lines } : empty)
    },
    [state, persist],
  )

  const clear = useCallback(() => persist(empty), [persist])

  const value = useMemo<CartApi>(
    () => ({
      ...state,
      count: state.lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: state.lines.reduce((n, l) => n + l.quantity * l.unitPrice, 0),
      add,
      setQuantity,
      clear,
    }),
    [state, add, setQuantity, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartApi {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
