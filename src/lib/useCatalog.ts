import { getRouteApi } from '@tanstack/react-router'
import { areaById } from './area'
import type { Area } from './catalog-constants'
import type { Catalog } from './catalog-server'

const storeRoute = getRouteApi('/_store')

/** The storefront catalog loaded by the /_store layout. */
export function useCatalog(): Catalog {
  const { kitchens, dishes } = storeRoute.useLoaderData()
  return { kitchens, dishes }
}

/** The customer's chosen city (cookie), defaulting to DEFAULT_AREA. */
export function useArea(): Area {
  return areaById(storeRoute.useLoaderData().areaId)
}
