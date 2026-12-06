import { useEffect } from 'react'
import { Outlet, createFileRoute, notFound } from '@tanstack/react-router'
import {
  ClockIcon,
  ConfettiIcon,
  MapPinIcon,
  MopedIcon,
  StorefrontIcon,
} from '@phosphor-icons/react'
import { Badge } from '#/components/ui/Badge'
import { ButtonLink } from '#/components/ui/Button'
import { SaveButton } from '#/components/store/SaveButton'
import { LinkTabs } from '#/components/ui/Tabs'
import { FoodThumb, Rating, toneFor } from '#/components/domain'
import { fetchKitchen, fetchKitchenReviews } from '#/lib/catalog-server'
import { timingSummary } from '#/lib/catalog'
import { recordKitchenReachView } from '#/lib/reach-analytics'
import { formatFeeRange } from '#/lib/format'
import { summarizeOperatingHours } from '#/lib/operating-hours'
import { isOpenNow } from '#/lib/ordering-schedule'

export const Route = createFileRoute('/_store/kitchen/$id')({
  loader: async ({ params }) => {
    const [page, reviews] = await Promise.allSettled([
      fetchKitchen({ data: params.id }),
      fetchKitchenReviews({ data: params.id }),
    ])
    if (page.status === 'rejected') throw page.reason
    if (!page.value) throw notFound()
    return {
      ...page.value,
      // A failed reviews read shouldn't take the kitchen page down.
      reviews: reviews.status === 'fulfilled' ? reviews.value : [],
    }
  },
  // Shareable SSR page: OG tags for WhatsApp / social previews.
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { kitchen } = loaderData
    const description = kitchen.tagline || kitchen.about.slice(0, 160)
    return {
      meta: [
        { title: `${kitchen.name} | Potlly` },
        { name: 'description', content: description },
        { property: 'og:title', content: kitchen.name },
        {
          property: 'og:description',
          content:
            `${description}${/[.!?]$/.test(description) ? '' : '.'} Order on Potlly.`.replace(
              /^\. /,
              '',
            ),
        },
        { property: 'og:type', content: 'restaurant' },
        ...(kitchen.imageUrl
          ? [{ property: 'og:image', content: kitchen.imageUrl }]
          : []),
      ],
    }
  },
  component: KitchenLayout,
})

function KitchenLayout() {
  const { kitchen: k, reviews } = Route.useLoaderData()
  // One profile view per browser, kitchen and UTC day (lib/reach-analytics.ts).
  useEffect(() => recordKitchenReachView(k.id), [k.id])
  const open = isOpenNow(k)
  return (
    <>
      <section className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center">
        <FoodThumb
          label={k.name}
          src={k.imageUrl}
          tone={toneFor(k.id)}
          className="aspect-16/10 w-full rounded-[1.25rem]"
        />
        <div>
          <div className="flex flex-wrap gap-2">
            {open ? (
              <Badge tone="positive">Open now</Badge>
            ) : (
              <Badge tone="negative">Closed now</Badge>
            )}
            {k.acceptsPreorders ? <Badge tone="info">Pre-orders</Badge> : null}
            {k.acceptsEtransfer ? <Badge>e-Transfer</Badge> : null}
          </div>
          <div className="mt-3 flex items-start justify-between gap-3">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
              {k.name}
            </h1>
            <SaveButton
              kind="kitchen"
              id={k.id}
              name={k.name}
              className="mt-1 border border-line"
            />
          </div>
          {k.tagline ? (
            <p className="mt-3 max-w-prose text-fg">{k.tagline}</p>
          ) : null}
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4">
            <Info label="Rating">
              {k.ratingCount > 0 ? (
                <Rating value={k.rating} count={k.ratingCount} />
              ) : (
                'No reviews yet'
              )}
            </Info>
            <Info label="Area">
              <span className="inline-flex items-center gap-1">
                <MapPinIcon size={14} />
                {k.area || 'Not set'}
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
                  {k.pickupArea || 'Available'}
                </span>
              ) : (
                'Not offered'
              )}
            </Info>
          </dl>
          <p className="mt-4 inline-flex items-start gap-1.5 text-sm text-fg-muted">
            <ClockIcon size={14} className="mt-0.5 shrink-0" />
            <span>
              {summarizeOperatingHours(k.operatingHours)}
              <br />
              {timingSummary(k)}
              {k.offersDelivery && k.deliveryEta
                ? `. Delivery usually ${k.deliveryEta}.`
                : ''}
            </span>
          </p>
          <ButtonLink
            to="/requests/new"
            search={{ kitchen: k.id }}
            variant="secondary"
            className="mt-5"
            icon={<ConfettiIcon size={16} />}
          >
            Request a custom order
          </ButtonLink>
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
              label: `Reviews (${reviews.length})`,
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
