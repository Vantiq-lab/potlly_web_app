import { createFileRoute, notFound } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { KitchenCard } from '#/components/store/KitchenCard'
import { kitchens } from '#/lib/mock'
import { COLLECTIONS } from '#/lib/collections'

export const Route = createFileRoute('/_store/browse/$collection')({
  loader: ({ params }) => {
    const c = COLLECTIONS.find((x) => x.slug === params.collection)
    if (!c) throw notFound()
    return { slug: c.slug }
  },
  component: Collection,
})

function Collection() {
  const { slug } = Route.useLoaderData()
  const c = COLLECTIONS.find((x) => x.slug === slug)!
  const list = kitchens.filter(c.match)
  return (
    <>
      <PageHeader title={c.label} description={c.description} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((k) => (
          <KitchenCard key={k.id} kitchen={k} />
        ))}
      </div>
    </>
  )
}
