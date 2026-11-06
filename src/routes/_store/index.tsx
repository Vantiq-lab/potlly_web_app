import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRightIcon, MapPinIcon } from '@phosphor-icons/react'
import { ButtonLink } from '#/components/ui/Button'
import { Section } from '#/components/ui/Card'
import { KitchenCard } from '#/components/store/KitchenCard'
import { DishCard } from '#/components/store/DishCard'
import { CATEGORY_ICONS, FoodThumb, Rating } from '#/components/domain'
import { CATEGORIES, DEFAULT_AREA, areaLabel } from '#/lib/catalog-constants'
import { COLLECTIONS } from '#/lib/collections'
import { dishes, kitchens } from '#/lib/mock'

export const Route = createFileRoute('/_store/')({
  component: Home,
})

// TODO(data): R kitchens, dishes, featured_kitchens (fallback: pickFeaturedKitchen in lib/catalog.ts).
function Home() {
  const featured = kitchens[0]
  return (
    <div className="flex flex-col gap-12">
      <section className="relative overflow-hidden rounded-[1.25rem] bg-promo text-white">
        <div className="grid gap-6 p-6 sm:p-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-center">
          <div>
            <p className="text-sm font-medium text-accent">
              Kitchen of the week
            </p>
            <h1 className="mt-3 font-display text-3xl leading-tight font-semibold tracking-tight sm:text-5xl">
              {featured.name}
            </h1>
            <p className="mt-3 max-w-md text-white/75">{featured.tagline}</p>
            <div className="mt-4 flex items-center gap-4 text-sm text-white/75">
              <Rating
                value={featured.rating}
                count={featured.ratingCount}
                className="[&_span]:text-white"
              />
              <span className="inline-flex items-center gap-1">
                <MapPinIcon size={14} />
                {featured.area}
              </span>
            </div>
            <ButtonLink
              to="/kitchen/$id"
              params={{ id: featured.id }}
              className="mt-6 rounded-full px-5"
              icon={null}
            >
              See the menu <ArrowRightIcon size={15} weight="bold" />
            </ButtonLink>
          </div>
          <FoodThumb
            label={featured.name}
            tone="brand"
            className="aspect-4/3 rounded-card"
          />
        </div>
      </section>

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

      <Section
        title={`Kitchens near ${areaLabel(DEFAULT_AREA)}`}
        description="Home cooks in your city, sorted by distance."
        actions={
          <Link to="/search" className="text-sm font-medium text-brand">
            See all
          </Link>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kitchens.slice(0, 6).map((k) => (
            <KitchenCard key={k.id} kitchen={k} />
          ))}
        </div>
      </Section>

      <Section title="Collections">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COLLECTIONS.map((c) => (
            <Link
              key={c.slug}
              to="/browse/$collection"
              params={{ collection: c.slug }}
              className="group rounded-card border border-line bg-surface-raised p-5 transition-colors hover:border-line-strong"
            >
              <h3 className="font-display text-lg font-semibold tracking-tight text-fg">
                {c.label}
              </h3>
              <p className="mt-1 text-sm text-fg-muted">{c.description}</p>
              <ArrowRightIcon
                size={16}
                className="mt-6 text-fg-subtle transition-transform duration-300 ease-out-soft group-hover:translate-x-1 group-hover:text-brand"
              />
            </Link>
          ))}
        </div>
      </Section>

      <Section title="Popular this week">
        <div className="grid gap-3 lg:grid-cols-2">
          {dishes
            .filter((d) => d.available)
            .slice(0, 6)
            .map((d) => (
              <DishCard key={d.id} dish={d} showKitchen />
            ))}
        </div>
      </Section>
    </div>
  )
}
