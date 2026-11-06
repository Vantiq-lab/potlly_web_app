import { createFileRoute, notFound } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { DishCard } from '#/components/store/DishCard'
import { DEFAULT_AREA } from '#/lib/catalog-constants'
import { getCollection, getKitchen } from '#/lib/catalog'
import type { CollectionSlug } from '#/lib/catalog'
import { useCatalog } from '#/lib/useCatalog'

// Mobile's collections: near-you, popular, top-rated (see getCollection in lib/catalog.ts).
const SLUGS: CollectionSlug[] = ['near-you', 'popular', 'top-rated']

export const Route = createFileRoute('/_store/browse/$collection')({
  loader: ({ params }) => {
    const slug = SLUGS.find((s) => s === params.collection)
    if (!slug) throw notFound()
    return { slug }
  },
  component: Collection,
})

function Collection() {
  const { slug } = Route.useLoaderData()
  const { kitchens, dishes } = useCatalog()
  // TODO(area): the customer's chosen city instead of DEFAULT_AREA.
  const c = getCollection(dishes, kitchens, slug, DEFAULT_AREA.name)
  if (!c) return null
  return (
    <>
      <PageHeader title={c.title} description={c.subtitle} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {c.dishes.map((d) => {
          const k = getKitchen(kitchens, d.kitchenId)
          return k ? (
            <DishCard key={d.id} dish={d} kitchen={k} showKitchen />
          ) : null
        })}
      </div>
      {c.dishes.length === 0 ? (
        <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
          Nothing here yet.
        </p>
      ) : null}
    </>
  )
}
