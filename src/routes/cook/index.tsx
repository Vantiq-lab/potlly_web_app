import { Link, createFileRoute } from '@tanstack/react-router'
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
// TODO(data, Phase 3 step 6): rating and reviews from kitchens / kitchen_reviews,
// points from rpc get_my_points. Still sample data below.
import { myKitchen, pointsSummary, reviews } from '#/lib/mock'

export const Route = createFileRoute('/cook/')({
  loader: () => fetchKitchenOrders(),
  component: CookHome,
})

const isLive = (o: Order) => o.status !== 'declined' && o.status !== 'cancelled'
const sameDay = (iso: string, day: Date) =>
  new Date(iso).toDateString() === day.toDateString()

function greeting(now: Date): string {
  const h = now.getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function CookHome() {
  const data = Route.useLoaderData()
  const session = useSession()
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
  const nextTier = pointsSummary.tiers.find((t) => !t.reached)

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
          value={myKitchen.rating.toFixed(1)}
          caption={`${myKitchen.ratingCount} reviews, 3 new this week`}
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
            <Meter
              label="Rating out of 5"
              value={myKitchen.rating / 5}
              tone="positive"
            />
          }
        />
        <StatCard
          icon={<TrophyIcon size={20} weight="fill" className="text-info" />}
          label="Challenge points"
          value={pointsSummary.total.toLocaleString('en-CA')}
          caption={
            nextTier
              ? `${(nextTier.points - pointsSummary.total).toLocaleString('en-CA')} to ${nextTier.name}`
              : 'Top tier reached'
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
              label="Progress to next tier"
              value={nextTier ? pointsSummary.total / nextTier.points : 1}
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
            {reviews.slice(0, 3).map((r) => (
              <li
                key={r.id}
                className="rounded-tile border border-line bg-surface p-3.5"
              >
                <div className="flex items-center justify-between">
                  <Stars value={r.rating} size={13} />
                  <span className="text-xs text-fg-subtle">{r.createdAt}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-fg">{r.body}</p>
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
