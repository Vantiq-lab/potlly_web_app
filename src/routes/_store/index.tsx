import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRightIcon, MapPinIcon } from '@phosphor-icons/react'
import { ButtonLink } from '#/components/ui/Button'
import { Section } from '#/components/ui/Card'
import { KitchenCard } from '#/components/store/KitchenCard'
import { DishCard } from '#/components/store/DishCard'
import { PromoCarousel, PromoCollage } from '#/components/store/PromoCarousel'
import type { PromoSlide } from '#/components/store/PromoCarousel'
import { CATEGORY_ICONS, FoodThumb, Rating, toneFor } from '#/components/domain'
import { CATEGORIES, areaLabel } from '#/lib/catalog-constants'
import { getHomeSections, getKitchen, pickFeaturedKitchen } from '#/lib/catalog'
import { fetchFeaturedOverride } from '#/lib/catalog-server'
import { isFestiveSeason } from '#/lib/custom-requests'
import { useArea, useCatalog } from '#/lib/useCatalog'

export const Route = createFileRoute('/_store/')({
  loader: () => fetchFeaturedOverride(),
  component: Home,
})

function Home() {
  const { kitchens, dishes } = useCatalog()
  const area = useArea()
  const AREA_NAME = area.name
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

  // TODO(data): promotions are static for now. Move them to a table or CMS
  // (schema changes live in ../HomeCookVenture) when campaigns need editing.
  const dishPhotos = dishes
    .filter((d) => d.imageUrl)
    .slice(0, 4)
    .map((d) => ({ id: d.id, label: d.name, src: d.imageUrl }))
  const kitchenPhotos = kitchens
    .filter((k) => k.imageUrl)
    .slice(0, 4)
    .map((k) => ({ id: k.id, label: k.name, src: k.imageUrl }))
  // Custom requests (mobile's CustomRequestBanner): holiday copy until
  // FESTIVE_UNTIL, when it also leads the carousel; evergreen copy after.
  const festive = isFestiveSeason()
  const customRequestSlide: PromoSlide = {
    id: 'custom-request',
    tone: 'promo',
    eyebrow: festive ? 'Hosting for the holidays?' : 'Planning a gathering?',
    title: festive
      ? 'Get a cook for your holiday feast'
      : 'Get food for your gathering',
    body: festive
      ? 'Christmas, Boxing Day or New Year: tell us what you need, and cooks near you send quotes.'
      : 'Tell us what you need, and cooks near you send quotes.',
    cta: (
      <ButtonLink to="/requests/new" className="rounded-full px-5">
        Ask for quotes <ArrowRightIcon size={15} weight="bold" />
      </ButtonLink>
    ),
    visual: <PromoCollage items={[...dishPhotos].reverse()} />,
  }
  const slides: PromoSlide[] = [
    ...(festive ? [customRequestSlide] : []),
    ...(featured
      ? [
          {
            id: 'kitchen-of-the-week',
            tone: 'promo' as const,
            eyebrow: 'Kitchen of the week',
            title: featured.kitchen.name,
            body: featured.headline || undefined,
            meta: (
              <>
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
              </>
            ),
            cta: (
              <ButtonLink
                to="/kitchen/$id"
                params={{ id: featured.kitchen.id }}
                className="rounded-full px-5"
              >
                See the menu <ArrowRightIcon size={15} weight="bold" />
              </ButtonLink>
            ),
            visual: (
              <FoodThumb
                label={featured.kitchen.name}
                src={featured.imageUrl}
                tone={toneFor(featured.kitchen.id)}
                className="h-full w-full rounded-none"
              />
            ),
          },
        ]
      : []),
    ...(festive ? [] : [customRequestSlide]),
    {
      id: 'order-ahead',
      tone: 'brand',
      eyebrow: 'Plan your week',
      title: 'Pre-order from local kitchens',
      body: 'Book your favourite jollof, soups and small chops days in advance.',
      cta: (
        <ButtonLink
          to="/search"
          variant="secondary"
          className="rounded-full px-5"
        >
          Browse kitchens <ArrowRightIcon size={15} weight="bold" />
        </ButtonLink>
      ),
      visual: <PromoCollage items={dishPhotos} />,
    },
    {
      id: 'cook-with-us',
      tone: 'neutral',
      eyebrow: 'For food entrepreneurs',
      title: 'Turn your kitchen into a business',
      body: 'Set your menu, hours and prices, and get order requests from your community.',
      cta: (
        <ButtonLink to="/sign-up" className="rounded-full px-5">
          Start cooking <ArrowRightIcon size={15} weight="bold" />
        </ButtonLink>
      ),
      visual: <PromoCollage items={kitchenPhotos} />,
    },
  ]

  return (
    <div className="flex flex-col gap-6 sm:gap-12">
      <PromoCarousel slides={slides} />

      <Section title="Browse by dish">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-1 lg:grid-cols-6 [&::-webkit-scrollbar]:hidden">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c.slug]
            return (
              <Link
                key={c.slug}
                to="/category/$slug"
                params={{ slug: c.slug }}
                className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface-raised py-1.5 pr-4 pl-1.5 whitespace-nowrap transition-colors hover:border-brand sm:min-w-32 sm:shrink sm:flex-col sm:items-start sm:gap-6 sm:rounded-card sm:p-4"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-10 sm:rounded-tile">
                  <Icon size={18} />
                </span>
                <span className="text-sm font-medium text-fg">{c.label}</span>
              </Link>
            )
          })}
        </div>
      </Section>

      {nearby.length ? (
        <Section
          title={`Kitchens near ${areaLabel(area)}`}
          description="Local food entrepreneurs in your city first."
          actions={
            <Link to="/search" className="text-sm font-medium text-brand">
              See all
            </Link>
          }
        >
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
            {nearby.map((k) => (
              <div
                key={k.id}
                className="flex w-[78%] shrink-0 snap-start flex-col sm:w-auto"
              >
                <KitchenCard kitchen={k} />
              </div>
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
