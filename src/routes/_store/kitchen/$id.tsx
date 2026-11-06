import { Outlet, createFileRoute, notFound } from '@tanstack/react-router'
import {
  ClockIcon,
  MapPinIcon,
  MopedIcon,
  StorefrontIcon,
} from '@phosphor-icons/react'
import { Badge } from '#/components/ui/Badge'
import { LinkTabs } from '#/components/ui/Tabs'
import { FoodThumb, Rating } from '#/components/domain'
import { formatFeeRange } from '#/lib/format'
import { kitchenById } from '#/lib/mock'

export const Route = createFileRoute('/_store/kitchen/$id')({
  loader: ({ params }) => {
    const kitchen = kitchenById(params.id)
    if (!kitchen) throw notFound()
    return kitchen
  },
  // Shareable SSR page: OG tags for WhatsApp / social previews.
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} | Potlly` },
          { name: 'description', content: loaderData.tagline },
          { property: 'og:title', content: loaderData.name },
          {
            property: 'og:description',
            content: `${loaderData.tagline} Order on Potlly.`,
          },
          { property: 'og:type', content: 'restaurant' },
        ]
      : [],
  }),
  component: KitchenLayout,
})

function KitchenLayout() {
  const k = Route.useLoaderData()
  return (
    <>
      <section className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center">
        <FoodThumb
          label={k.name}
          tone={k.tone}
          className="aspect-16/10 rounded-[1.25rem]"
        />
        <div>
          <div className="flex flex-wrap gap-2">
            {k.isOpen ? (
              <Badge tone="positive">Open now</Badge>
            ) : (
              <Badge tone="negative">Closed now</Badge>
            )}
            {k.acceptsPreorder ? <Badge tone="info">Pre-orders</Badge> : null}
            {k.acceptsEtransfer ? <Badge>e-Transfer</Badge> : null}
          </div>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {k.name}
          </h1>
          <p className="mt-1 text-fg-muted">by {k.chef}</p>
          <p className="mt-3 max-w-prose text-fg">{k.tagline}</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4">
            <Info label="Rating">
              <Rating value={k.rating} count={k.ratingCount} />
            </Info>
            <Info label="Area">
              <span className="inline-flex items-center gap-1">
                <MapPinIcon size={14} />
                {k.area}
              </span>
            </Info>
            <Info label="Delivery">
              {k.offersDelivery ? (
                <span className="inline-flex items-center gap-1">
                  <MopedIcon size={14} />
                  {formatFeeRange(k.deliveryFee, k.deliveryFeeMax)}
                </span>
              ) : (
                'Not offered'
              )}
            </Info>
            <Info label="Pickup">
              {k.offersPickup ? (
                <span className="inline-flex items-center gap-1">
                  <StorefrontIcon size={14} />
                  Available
                </span>
              ) : (
                'Not offered'
              )}
            </Info>
          </dl>
          <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-fg-muted">
            <ClockIcon size={14} />
            {k.hours}
          </p>
        </div>
      </section>

      <div className="mt-8 mb-6 border-b border-line pb-3">
        <LinkTabs
          label="Kitchen sections"
          tabs={[
            {
              to: '/kitchen/$id',
              params: { id: k.id },
              label: 'Overview',
              exact: true,
            },
            { to: '/kitchen/$id/menu', params: { id: k.id }, label: 'Menu' },
            {
              to: '/kitchen/$id/reviews',
              params: { id: k.id },
              label: `Reviews (${k.ratingCount})`,
            },
          ]}
        />
      </div>
      <Outlet />
    </>
  )
}

function Info({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-tile border border-line bg-surface-raised px-3 py-2.5">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-fg">{children}</dd>
    </div>
  )
}
