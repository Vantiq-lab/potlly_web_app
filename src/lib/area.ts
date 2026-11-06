import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'
import { AREAS, DEFAULT_AREA } from './catalog-constants'
import type { Area } from './catalog-constants'

/**
 * The customer's chosen city (mobile: location-store, on device). Stored in a
 * cookie, not localStorage, because "near you" sections render on the server.
 */
export const AREA_COOKIE = 'potlly_area'
const ONE_YEAR = 60 * 60 * 24 * 365

export function areaById(id: string | null | undefined): Area {
  return AREAS.find((a) => a.id === id) ?? DEFAULT_AREA
}

/** Reads the area cookie for loaders (SSR and client navigation). */
export const fetchAreaId = createServerFn({ method: 'GET' }).handler(
  async (): Promise<string> => areaById(getCookie(AREA_COOKIE)).id,
)

/** Browser: remember the area. Call router.invalidate() afterwards. */
export function saveAreaCookie(area: Area) {
  document.cookie = `${AREA_COOKIE}=${encodeURIComponent(area.id)}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`
}
