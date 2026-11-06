import { Link, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { CATEGORY_ICONS } from '#/components/domain'
import { CATEGORIES } from '#/lib/catalog-constants'
import { getDishesByCategory } from '#/lib/catalog'
import { useCatalog } from '#/lib/useCatalog'

export const Route = createFileRoute('/_store/categories')({
  component: Categories,
})

function Categories() {
  const { dishes } = useCatalog()
  return (
    <>
      <PageHeader
        title="Categories"
        description="Browse dishes from every kitchen by type."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => {
          const Icon = CATEGORY_ICONS[c.slug]
          const n = getDishesByCategory(dishes, c.slug).length
          return (
            <Link
              key={c.slug}
              to="/category/$slug"
              params={{ slug: c.slug }}
              className="flex items-center gap-4 rounded-card border border-line bg-surface-raised p-5 transition-colors hover:border-brand"
            >
              <span className="flex size-12 items-center justify-center rounded-tile bg-brand-soft text-brand">
                <Icon size={24} />
              </span>
              <span>
                <span className="block font-display text-lg font-semibold tracking-tight text-fg">
                  {c.label}
                </span>
                <span className="block text-sm text-fg-muted">
                  {n} {n === 1 ? 'dish' : 'dishes'}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
