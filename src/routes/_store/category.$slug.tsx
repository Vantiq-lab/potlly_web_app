import { createFileRoute, notFound } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { DishCard } from '#/components/store/DishCard'
import { getCategory } from '#/lib/catalog-constants'
import { getDishesByCategory, getKitchen } from '#/lib/catalog'
import { useCatalog } from '#/lib/useCatalog'

export const Route = createFileRoute('/_store/category/$slug')({
  loader: ({ params }) => {
    const category = getCategory(params.slug)
    if (!category) throw notFound()
    return { slug: category.slug, label: category.label }
  },
  component: CategoryPage,
})

function CategoryPage() {
  const category = Route.useLoaderData()
  const { kitchens, dishes } = useCatalog()
  const list = getDishesByCategory(dishes, category.slug)
  return (
    <>
      <PageHeader
        title={category.label}
        description={`${list.length} ${list.length === 1 ? 'dish' : 'dishes'} from kitchens on Potlly.`}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {list.map((d) => {
          const k = getKitchen(kitchens, d.kitchenId)
          return k ? (
            <DishCard key={d.id} dish={d} kitchen={k} showKitchen />
          ) : null
        })}
      </div>
    </>
  )
}
