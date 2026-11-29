import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { useRouter } from '@tanstack/react-router'
import { dishPrice, hasOptions, optionPrice } from './catalog'
import type { Dish, DishOption, Kitchen } from './catalog'

/**
 * One-kitchen cart, persisted in localStorage (mobile: cart-store, persisted with
 * AsyncStorage under `potlly.cart`). Adding a dish from another kitchen asks first.
 * Prices here are display-only: place_order re-prices from dishes on the server.
 */
export interface CartLine {
  dishId: string
  /**
   * The chosen size, or null for a one-price dish. Two sizes of one dish are
   * two lines. Missing on carts saved before sizes shipped (read as null).
   */
  optionId?: string | null
  /** The size's label when added ("Small Tray"). */
  optionLabel?: string
  name: string
  /** Price when added. Display reads the live price from the fields below. */
  unitPrice: number
  quantity: number
  /** Regular price in cents (of the size, for a sized dish). Missing on carts saved before discounts shipped. */
  price?: number
  discountPercent?: number | null
  discountEndsAt?: string | null
}

/** A cart line priced now: `unitPrice` is what's paid, `regularUnitPrice` the list price. */
export interface PricedCartLine extends CartLine {
  regularUnitPrice: number
}

interface CartState {
  kitchenId: string | null
  kitchenName: string | null
  lines: CartLine[]
}

type KitchenRef = Pick<Kitchen, 'id' | 'name'>

interface PendingSwitch {
  dish: Dish
  option: DishOption | undefined
  kitchen: KitchenRef
  quantity: number
}

interface CartApi extends Omit<CartState, 'lines'> {
  lines: PricedCartLine[]
  count: number
  /**
   * Adds to the cart; a dish from another kitchen waits in `pendingSwitch` for
   * confirmation. A dish with sizes needs `option` and is ignored without one.
   */
  add: (
    dish: Dish,
    kitchen: KitchenRef,
    quantity?: number,
    option?: DishOption,
  ) => void
  /** Set when the customer tried to add a dish from a different kitchen. */
  pendingSwitch: PendingSwitch | null
  confirmSwitch: () => void
  cancelSwitch: () => void
  setQuantity: (
    dishId: string,
    optionId: string | null,
    quantity: number,
  ) => void
  clear: () => void
}

/** Identifies a cart line: dish + size. */
export function cartLineKey(l: Pick<CartLine, 'dishId' | 'optionId'>): string {
  return `${l.dishId}/${l.optionId ?? ''}`
}

const sameLine = (l: CartLine, dishId: string, optionId: string | null) =>
  l.dishId === dishId && (l.optionId ?? null) === optionId

const STORAGE_KEY = 'potlly.cart'
const empty: CartState = { kitchenId: null, kitchenName: null, lines: [] }

function isCartState(value: unknown): value is CartState {
  const v = value as Partial<CartState> | null
  return !!v && Array.isArray(v.lines) && 'kitchenId' in v
}

const CartContext = createContext<CartApi | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [state, setState] = useState<CartState>(empty)
  const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch | null>(null)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      const parsed: unknown = raw ? JSON.parse(raw) : null
      // Older carts (sample-data era) have no kitchenName; keep them readable.
      if (isCartState(parsed)) setState({ ...empty, ...parsed })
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

  /** Adds to `base`, which is the current cart or an empty one when switching kitchens. */
  const addTo = useCallback(
    (
      base: CartState,
      dish: Dish,
      option: DishOption | undefined,
      kitchen: KitchenRef,
      quantity: number,
    ) => {
      const optionId = option?.id ?? null
      const existing = base.lines.find((l) => sameLine(l, dish.id, optionId))
      const lines = existing
        ? base.lines.map((l) =>
            sameLine(l, dish.id, optionId)
              ? { ...l, quantity: l.quantity + quantity }
              : l,
          )
        : [
            ...base.lines,
            {
              dishId: dish.id,
              optionId,
              optionLabel: option?.label,
              name: dish.name,
              unitPrice: option ? optionPrice(dish, option) : dishPrice(dish),
              price: option ? option.price : dish.price,
              discountPercent: dish.discountPercent,
              discountEndsAt: dish.discountEndsAt,
              quantity,
            },
          ]
      persist({ kitchenId: kitchen.id, kitchenName: kitchen.name, lines })
      const title = option ? `${dish.name} · ${option.label}` : dish.name
      // One id so quick repeat adds update this toast instead of stacking.
      toast.success(
        quantity > 1 ? `Added ${quantity} × ${title}` : `Added ${title}`,
        {
          id: 'cart-add',
          description: `From ${kitchen.name}`,
          action: {
            label: 'View cart',
            onClick: () => void router.navigate({ to: '/cart' }),
          },
        },
      )
    },
    [persist, router],
  )

  // Mobile cart-store rule: one kitchen per cart; switching asks before clearing.
  const add = useCallback(
    (dish: Dish, kitchen: KitchenRef, quantity = 1, option?: DishOption) => {
      if (hasOptions(dish) && !option) return
      if (state.lines.length && state.kitchenId !== dish.kitchenId) {
        setPendingSwitch({ dish, option, kitchen, quantity })
        return
      }
      addTo(
        state.kitchenId === dish.kitchenId ? state : empty,
        dish,
        option,
        kitchen,
        quantity,
      )
    },
    [state, addTo],
  )

  const confirmSwitch = useCallback(() => {
    if (pendingSwitch) {
      addTo(
        empty,
        pendingSwitch.dish,
        pendingSwitch.option,
        pendingSwitch.kitchen,
        pendingSwitch.quantity,
      )
    }
    setPendingSwitch(null)
  }, [pendingSwitch, addTo])

  const cancelSwitch = useCallback(() => setPendingSwitch(null), [])

  const setQuantity = useCallback(
    (dishId: string, optionId: string | null, quantity: number) => {
      const lines = state.lines
        .map((l) => (sameLine(l, dishId, optionId) ? { ...l, quantity } : l))
        .filter((l) => l.quantity > 0)
      persist(lines.length ? { ...state, lines } : empty)
    },
    [state, persist],
  )

  const clear = useCallback(() => persist(empty), [persist])

  const value = useMemo<CartApi>(() => {
    // Re-price on every read so an expired sale doesn't linger in the cart.
    const lines = state.lines.map((l): PricedCartLine => {
      const regular = l.price ?? l.unitPrice
      return {
        ...l,
        optionId: l.optionId ?? null,
        regularUnitPrice: regular,
        unitPrice: dishPrice({
          price: regular,
          discountPercent: l.discountPercent ?? null,
          discountEndsAt: l.discountEndsAt ?? null,
        }),
      }
    })
    return {
      ...state,
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      add,
      pendingSwitch,
      confirmSwitch,
      cancelSwitch,
      setQuantity,
      clear,
    }
  }, [
    state,
    add,
    pendingSwitch,
    confirmSwitch,
    cancelSwitch,
    setQuantity,
    clear,
  ])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartApi {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
