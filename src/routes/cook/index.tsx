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
import {
  kitchenOrders,
  myKitchen,
  orderTotal,
  pointsSummary,
  reviews,
} from '#/lib/mock'

export const Route = createFileRoute('/cook/')({
  component: CookHome,
})

// TODO(data): R orders (today), kitchens, kitchen_reviews, rpc get_my_points, rpc get_my_reach_dashboard.
function CookHome() {
  const today = kitchenOrders.filter((o) => o.placedAt.startsWith('2026-11-06'))
  const pending = today.filter((o) => o.status === 'requested')
  const earned = today
    .filter((o) => o.status !== 'declined' && o.status !== 'cancelled')
    .reduce((sum, o) => sum + orderTotal(o), 0)
  const nextTier = pointsSummary.tiers.find((t) => !t.reached)

  return (
    <>
      <PageHeader
        title={`Good afternoon, ${myKitchen.chef.split(' ')[0]}`}
        description={`Friday, November 6. ${pending.length} new requests are waiting for you.`}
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
          delta={12.5}
          visual={
            <BarSpark
              label="Orders per hour today"
              values={[1, 0, 2, 1, 3, 2, 4, 3, 2, 5, 4, 6, 3, 5, 7, 4]}
              highlightFrom={11}
            />
          }
        />
        <StatCard
          icon={
            <WalletIcon size={20} weight="fill" className="text-positive" />
          }
          label="Earned today"
          value={formatPrice(earned)}
          caption="Cash and e-Transfer, before costs"
          delta={8.2}
          visual={
            <BarSpark
              label="Earnings by day this week"
              values={[42, 55, 38, 61, 70, 66, 88, 52, 74, 69, 91, 83, 77, 95]}
              highlightFrom={10}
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
        <OrderBoardPreview orders={kitchenOrders} />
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
            {kitchenOrders.slice(0, 6).map((o) => (
              <li key={o.id}>
                <Link
                  to="/cook/orders/$id"
                  params={{ id: o.id }}
                  className="-mx-2 flex items-center gap-3 rounded-control px-2 py-3 hover:bg-surface-hover"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">
                      {o.customer}
                    </span>
                    <span className="block text-xs text-fg-muted">
                      {o.code}, {formatTime(o.placedAt)},{' '}
                      {o.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}
                    </span>
                  </span>
                  <span className="text-sm font-semibold text-fg tabular-nums">
                    {formatPrice(orderTotal(o))}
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
