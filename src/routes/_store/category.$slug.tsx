import { createFileRoute, notFound } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { DishCard } from '#/components/store/DishCard'
import { getCategory } from '#/lib/catalog-constants'
import { dishes } from '#/lib/mock'

export const Route = createFileRoute('/_store/category/$slug')({
  loader: ({ params }) => {
    const category = getCategory(params.slug)
    if (!category) throw notFound()
    return category
  },
  component: CategoryPage,
})

function CategoryPage() {
  const category = Route.useLoaderData()
  const list = dishes.filter((d) => d.category === category.slug)
  return (
    <>
      <PageHeader
        title={category.label}
        description={`${list.length} dishes from kitchens near you.`}
      />
      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((d) => (
          <DishCard key={d.id} dish={d} showKitchen />
        ))}
      </div>
    </>
  )
}
