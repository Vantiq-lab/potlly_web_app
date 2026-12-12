import { Link, createFileRoute, getRouteApi } from '@tanstack/react-router'
import {
  ArrowUpRightIcon,
  ChatCircleTextIcon,
  ReceiptIcon,
  StarIcon,
  TrophyIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import { BarSpark, Meter, StatCard } from '#/components/ui/StatCard'
import { Card, CardHeader, Section } from '#/components/ui/Card'
import { PageHeader } from '#/components/ui/PageHeader'
import { ButtonLink } from '#/components/ui/Button'
import { OrderStatusBadge, Stars, formatTime } from '#/components/domain'
import { OrderBoardPreview } from '#/components/cook/OrderBoard'
import { formatPrice } from '#/lib/format'
import { useKitchenOrders } from '#/lib/kitchen-orders'
import { fetchKitchenOrders } from '#/lib/orders-server'
import type { Order } from '#/lib/ordering'
import { useSession } from '#/lib/useSession'
import { fetchKitchenReviews } from '#/lib/catalog-server'
import { relativeTimeSince } from '#/lib/catalog-constants'
import { buildLadder, firstOpenRequirement } from '#/lib/kitchen-points'
import { useKitchenPoints } from '#/lib/kitchen-points-client'

export const Route = createFileRoute('/cook/')({
  loader: async () => {
    const data = await fetchKitchenOrders()
    // Reviews are a nice-to-have here: a failed read shouldn't take the page down.
    const reviews = data.kitchen
      ? await fetchKitchenReviews({ data: data.kitchen.id }).catch(() => [])
      : []
    return { ...data, reviews }
  },
  component: CookHome,
})

const cookRoute = getRouteApi('/cook')
const WEEK_MS = 7 * 86_400_000

const isLive = (o: Order) => o.status !== 'declined' && o.status !== 'cancelled'
const sameDay = (iso: string, day: Date) =>
  new Date(iso).toDateString() === day.toDateString()

function greeting(now: Date): string {
  const h = now.getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function CookHome() {
  const data = Route.useLoaderData()
  const { kitchen } = cookRoute.useLoaderData()
  const session = useSession()
  // Read in the browser, like mobile; null until loaded so it never shows a made-up zero.
  const { data: points, error: pointsError } = useKitchenPoints(
    kitchen !== null,
  )
  // Live, so the counts and board preview move as orders arrive.
  const { orders } = useKitchenOrders({
    initial: data.orders,
    kitchenId: data.kitchen?.id ?? null,
    newOrderAlerts: data.newOrderAlerts,
  })
  const now = new Date()
  const today = orders.filter((o) => sameDay(o.createdAt, now))
  const pending = orders.filter((o) => o.status === 'requested')
  const earned = today.filter(isLive).reduce((sum, o) => sum + o.total, 0)
  const perHour = Array.from(
    { length: now.getHours() + 1 },
    (_, h) =>
      today.filter((o) => new Date(o.createdAt).getHours() === h).length,
  )
  const lastWeek = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now)
    day.setDate(now.getDate() - (6 - i))
    return orders
      .filter((o) => isLive(o) && sameDay(o.createdAt, day))
      .reduce((sum, o) => sum + o.total, 0)
  })
  const firstName = session?.fullName.split(' ')[0] ?? ''
  const rating = kitchen?.rating ?? 0
  const ratingCount = kitchen?.ratingCount ?? 0
  const newReviews = data.reviews.filter(
    (r) => now.getTime() - Date.parse(r.createdAt) < WEEK_MS,
  ).length
  const ladder = points ? buildLadder(points.lifetime, points.rewards) : null
  const openReq =
    points && ladder ? firstOpenRequirement(ladder, points.gates) : null

  return (
    <>
      <PageHeader
        title={`${greeting(now)}${firstName ? `, ${firstName}` : ''}`}
        description={`${now.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}. ${
          pending.length === 0
            ? 'No requests waiting.'
            : `${pending.length} new ${pending.length === 1 ? 'request is' : 'requests are'} waiting for you.`
        }`}
        actions={
          <ButtonLink
            to="/cook/orders"
            icon={<ReceiptIcon size={16} weight="bold" />}
          >
            Review requests
          </ButtonLink>
        }
      />

      {kitchen && !kitchen.isPublished ? (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-3 border-warning p-5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-fg">
              Your kitchen is hidden from customers
            </h2>
            <p className="text-[13px] text-fg-muted">
              Customers can't find or order from it until you publish it.
            </p>
          </div>
          <ButtonLink to="/cook/kitchen/preview" size="sm">
            Go live
          </ButtonLink>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<ReceiptIcon size={20} weight="fill" className="text-brand" />}
          label="Orders today"
          value={String(today.length)}
          caption={
            <>
              <span className="font-semibold text-warning">
                {pending.length} waiting
              </span>{' '}
              for a reply
            </>
          }
          visual={
            <BarSpark
              label="Orders per hour today"
              values={perHour}
              highlightFrom={Math.max(0, perHour.length - 3)}
            />
          }
        />
        <StatCard
          icon={
            <WalletIcon size={20} weight="fill" className="text-positive" />
          }
          label="Earned today"
          value={formatPrice(earned)}
          caption="Orders placed today, excluding declined and cancelled"
          visual={
            <BarSpark
              label="Order value by day, last 7 days"
              values={lastWeek}
              highlightFrom={6}
            />
          }
        />
        <StatCard
          icon={<StarIcon size={20} weight="fill" className="text-accent" />}
          label="Rating"
          value={ratingCount > 0 ? rating.toFixed(1) : '-'}
          caption={
            ratingCount > 0
              ? `${ratingCount} ${ratingCount === 1 ? 'rating' : 'ratings'}${newReviews ? `, ${newReviews} new this week` : ''}`
              : 'No ratings yet'
          }
          action={
            <Link
              to="/cook/reviews"
              aria-label="Open reviews"
              className="flex size-8 items-center justify-center rounded-full border border-line text-fg-muted hover:text-fg"
            >
              <ArrowUpRightIcon size={14} />
            </Link>
          }
          visual={
            <Meter label="Rating out of 5" value={rating / 5} tone="positive" />
          }
        />
        <StatCard
          icon={<TrophyIcon size={20} weight="fill" className="text-info" />}
          label="Challenge points"
          value={points ? points.lifetime.toLocaleString('en-CA') : '-'}
          caption={
            !points || !ladder
              ? pointsError
                ? 'Points are unavailable right now'
                : 'Loading your points'
              : ladder.next
                ? ladder.pointsToGo > 0
                  ? `${ladder.pointsToGo.toLocaleString('en-CA')} pts to voucher ${ladder.next.tier}`
                  : openReq
                    ? `Still needed: ${openReq.label.toLowerCase()}`
                    : `Points done for voucher ${ladder.next.tier}`
                : 'All five vouchers reached'
          }
          action={
            <Link
              to="/cook/challenge"
              aria-label="Open challenge"
              className="flex size-8 items-center justify-center rounded-full border border-line text-fg-muted hover:text-fg"
            >
              <ArrowUpRightIcon size={14} />
            </Link>
          }
          visual={
            <Meter
              label="Progress to the next voucher"
              value={ladder?.progress ?? 0}
              tone="info"
            />
          }
        />
      </div>

      <hr className="my-8 border-line" />

      <Section
        title="Order board"
        description="Today's orders by stage. Open the full board to accept and advance them."
        actions={
          <ButtonLink to="/cook/orders" variant="secondary" size="sm">
            Open board
          </ButtonLink>
        }
      >
        <OrderBoardPreview orders={orders} />
      </Section>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <CardHeader
            icon={<ReceiptIcon size={18} className="text-fg-muted" />}
            title="Recent orders"
            action={
              <Link
                to="/cook/orders"
                className="text-sm font-medium text-brand"
              >
                View all
              </Link>
            }
          />
          <ul className="mt-4 divide-y divide-line">
            {orders.length === 0 ? (
              <li className="py-6 text-center text-sm text-fg-muted">
                No orders yet. They'll show up here as customers order.
              </li>
            ) : null}
            {orders.slice(0, 6).map((o) => (
              <li key={o.id}>
                <Link
                  to="/cook/orders/$id"
                  params={{ id: o.id }}
                  className="-mx-2 flex items-center gap-3 rounded-control px-2 py-3 hover:bg-surface-hover"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">
                      {o.customerName}
                    </span>
                    <span className="block text-xs text-fg-muted">
                      {o.code}, {formatTime(o.createdAt)},{' '}
                      {o.fulfillment === 'delivery' ? 'Delivery' : 'Pickup'}
                    </span>
                  </span>
                  <span className="text-sm font-semibold text-fg tabular-nums">
                    {formatPrice(o.total)}
                  </span>
                  <OrderStatusBadge status={o.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <CardHeader
            icon={<ChatCircleTextIcon size={18} className="text-fg-muted" />}
            title="Latest reviews"
            action={
              <Link
                to="/cook/reviews"
                className="text-sm font-medium text-brand"
              >
                Reply
              </Link>
            }
          />
          <ul className="mt-4 flex flex-col gap-4">
            {data.reviews.length === 0 ? (
              <li className="py-6 text-center text-sm text-fg-muted">
                No reviews yet. They'll show up here after customers order.
              </li>
            ) : null}
            {data.reviews.slice(0, 3).map((r) => (
              <li
                key={r.id}
                className="rounded-tile border border-line bg-surface p-3.5"
              >
                <div className="flex items-center justify-between">
                  <Stars value={r.rating} size={13} />
                  <span className="text-xs text-fg-subtle">
                    {relativeTimeSince(r.createdAt)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-fg">
                  {r.comment || 'Rated without a comment.'}
                </p>
                {r.reply ? null : (
                  <p className="mt-2 text-xs font-medium text-warning">
                    Awaiting your reply
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
