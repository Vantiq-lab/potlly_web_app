import { useSyncExternalStore } from 'react'

/**
 * Saved dishes and kitchens, mirroring HomeCookVenture/src/stores/favorites-store.ts:
 * device-local (there is no table yet), ids most-recently-saved first, under
 * `potlly.favorites`. A tiny external store so every heart stays in sync.
 */
interface Favorites {
  dishIds: string[]
  kitchenIds: string[]
}

const KEY = 'potlly.favorites'
const EMPTY: Favorites = { dishIds: [], kitchenIds: [] }
let current: Favorites = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function load(): Favorites {
  if (loaded || typeof window === 'undefined') return current
  loaded = true
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(KEY) ?? 'null',
    ) as Partial<Favorites> | null
    current = {
      dishIds: Array.isArray(parsed?.dishIds) ? parsed.dishIds : [],
      kitchenIds: Array.isArray(parsed?.kitchenIds) ? parsed.kitchenIds : [],
    }
  } catch {
    current = EMPTY
  }
  return current
}

function set(next: Favorites) {
  current = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage blocked: keep it for this tab only.
  }
  listeners.forEach((l) => l())
}

function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Server render and first paint see EMPTY, so hydration matches; then storage loads. */
export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, load, () => EMPTY)
  return {
    ...favorites,
    toggleDish: (id: string) =>
      set({ ...load(), dishIds: toggle(load().dishIds, id) }),
    toggleKitchen: (id: string) =>
      set({ ...load(), kitchenIds: toggle(load().kitchenIds, id) }),
  }
}
