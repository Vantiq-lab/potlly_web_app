import { getRouteApi } from '@tanstack/react-router'
import type { Catalog } from './catalog-server'

const storeRoute = getRouteApi('/_store')

/** The storefront catalog loaded by the /_store layout. */
export function useCatalog(): Catalog {
  return storeRoute.useLoaderData()
}
