import type { Kitchen } from './mock'

/** Storefront collections (mobile: browse/[collection]). Predicates run over the loaded catalog. */
export const COLLECTIONS = [
  {
    slug: 'open-now',
    label: 'Open now',
    description: 'Kitchens taking orders right now',
    match: (k: Kitchen) => k.isOpen,
  },
  {
    slug: 'top-rated',
    label: 'Top rated',
    description: 'Rated 4.7 and up by customers',
    match: (k: Kitchen) => k.rating >= 4.7,
  },
  {
    slug: 'free-delivery',
    label: 'Free delivery',
    description: 'No delivery fee',
    match: (k: Kitchen) => k.offersDelivery && k.deliveryFee === 0,
  },
  {
    slug: 'pre-order',
    label: 'Book ahead',
    description: 'Pre-order for the weekend',
    match: (k: Kitchen) => k.acceptsPreorder,
  },
] as const
