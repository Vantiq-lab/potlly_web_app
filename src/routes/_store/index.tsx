import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRightIcon, MapPinIcon } from '@phosphor-icons/react'
import { ButtonLink } from '#/components/ui/Button'
import { Section } from '#/components/ui/Card'
import { KitchenCard } from '#/components/store/KitchenCard'
import { DishCard } from '#/components/store/DishCard'
import { CATEGORY_ICONS, FoodThumb, Rating, toneFor } from '#/components/domain'
import { CATEGORIES, DEFAULT_AREA, areaLabel } from '#/lib/catalog-constants'
import { getHomeSections, getKitchen, pickFeaturedKitchen } from '#/lib/catalog'
import { fetchFeaturedOverride } from '#/lib/catalog-server'
import { useCatalog } from '#/lib/useCatalog'

export const Route = createFileRoute('/_store/')({
  loader: () => fetchFeaturedOverride(),
  component: Home,
})

// TODO(area): the customer's chosen city (stored locally, like mobile) instead of DEFAULT_AREA.
const AREA_NAME = DEFAULT_AREA.name

function Home() {
  const { kitchens, dishes } = useCatalog()
  const { weekKey, override } = Route.useLoaderData()
  const featured = pickFeaturedKitchen(
    kitchens,
    dishes,
    weekKey,
    override,
    AREA_NAME,
  )
  const sections = getHomeSections(dishes, kitchens, AREA_NAME).filter(
    (s) => s.dishes.length > 0,
  )
  const nearby = [...kitchens]
    .sort(
      (a, b) =>
        Number(b.area.toLowerCase().startsWith(AREA_NAME.toLowerCase())) -
        Number(a.area.toLowerCase().startsWith(AREA_NAME.toLowerCase())),
    )
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-12">
      {featured ? (
        <section className="relative overflow-hidden rounded-[1.25rem] bg-promo text-white">
          <div className="grid gap-6 p-6 sm:p-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-center">
            <div>
              <p className="text-sm font-medium text-accent">
                Kitchen of the week
              </p>
              <h1 className="mt-3 font-display text-3xl leading-tight font-semibold tracking-tight sm:text-5xl">
                {featured.kitchen.name}
              </h1>
              {featured.headline ? (
                <p className="mt-3 max-w-md text-white/75">
                  {featured.headline}
                </p>
              ) : null}
              <div className="mt-4 flex items-center gap-4 text-sm text-white/75">
                {featured.kitchen.ratingCount > 0 ? (
                  <Rating
                    value={featured.kitchen.rating}
                    count={featured.kitchen.ratingCount}
                    className="[&_span]:text-white"
                  />
                ) : null}
                {featured.kitchen.area ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon size={14} />
                    {featured.kitchen.area}
                  </span>
                ) : null}
              </div>
              <ButtonLink
                to="/kitchen/$id"
                params={{ id: featured.kitchen.id }}
                className="mt-6 rounded-full px-5"
              >
                See the menu <ArrowRightIcon size={15} weight="bold" />
              </ButtonLink>
            </div>
            <FoodThumb
              label={featured.kitchen.name}
              src={featured.imageUrl}
              tone={toneFor(featured.kitchen.id)}
              className="aspect-4/3 w-full rounded-card"
            />
          </div>
        </section>
      ) : null}

      <Section title="Browse by dish">
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c.slug]
            return (
              <Link
                key={c.slug}
                to="/category/$slug"
                params={{ slug: c.slug }}
                className="flex min-w-32 flex-col items-start gap-6 rounded-card border border-line bg-surface-raised p-4 transition-colors hover:border-brand"
              >
                <span className="flex size-10 items-center justify-center rounded-tile bg-brand-soft text-brand">
                  <Icon size={20} />
                </span>
                <span className="text-sm font-medium text-fg">{c.label}</span>
              </Link>
            )
          })}
        </div>
      </Section>

      {nearby.length ? (
        <Section
          title={`Kitchens near ${areaLabel(DEFAULT_AREA)}`}
          description="Home cooks in your city first."
          actions={
            <Link to="/search" className="text-sm font-medium text-brand">
              See all
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {nearby.map((k) => (
              <KitchenCard key={k.id} kitchen={k} />
            ))}
          </div>
        </Section>
      ) : (
        <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-sm text-fg-muted">
          No kitchens are taking orders yet. Check back soon.
        </p>
      )}

      {sections.map((s) => (
        <Section
          key={s.key}
          title={s.title}
          description={s.subtitle}
          actions={
            <Link
              to="/browse/$collection"
              params={{ collection: s.key }}
              className="text-sm font-medium text-brand"
            >
              See all
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {s.dishes.map((d) => {
              const k = getKitchen(kitchens, d.kitchenId)
              return k ? (
                <DishCard key={d.id} dish={d} kitchen={k} showKitchen />
              ) : null
            })}
          </div>
        </Section>
      ))}
    </div>
  )
}
