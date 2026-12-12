import {
  createFileRoute,
  getRouteApi,
  useNavigate,
} from '@tanstack/react-router'
import {
  ChartLineUpIcon,
  EyeIcon,
  ForkKnifeIcon,
  ReceiptIcon,
  StarIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card, CardHeader } from '#/components/ui/Card'
import { SegmentTabs } from '#/components/ui/Tabs'
import { BarSpark, Meter, Ring, StatCard } from '#/components/ui/StatCard'
import { formatPrice } from '#/lib/format'
import { fetchKitchenOrdersSince } from '#/lib/orders-server'
import type { Order } from '#/lib/ordering'
import { fetchReachDashboard } from '#/lib/reach-analytics'
import type { ReachActivity, ReachMetric } from '#/lib/reach-analytics'
import { useRemote } from '#/lib/use-remote'

type Days = 7 | 30

export const Route = createFileRoute('/cook/analytics')({
  validateSearch: (s: Record<string, unknown>): { days?: Days } =>
    Number(s.days) === 30 ? { days: 30 } : {},
  loaderDeps: ({ search }) => ({ days: search.days ?? 7 }),
  // This period and the one before it, to compare the two.
  loader: ({ deps }) => fetchKitchenOrdersSince({ data: deps.days * 2 }),
  head: () => ({ meta: [{ title: 'Analytics | Potlly' }] }),
  component: Analytics,
})

const cookRoute = getRouteApi('/cook')
const DAY_MS = 86_400_000

/** Orders that went ahead: declined and cancelled ones don't count. */
const counts = (o: Order) => o.status !== 'declined' && o.status !== 'cancelled'

/** Percent change, or undefined when there is nothing to compare with. */
function change(current: number, previous: number): number | undefined {
  if (previous === 0) return undefined
  return Math.round(((current - previous) / previous) * 1000) / 10
}

function reachCaption(metric: ReachMetric, period: string): string {
  if (metric.previous === 0) {
    return metric.current > 0 ? `New in the ${period}` : 'No views yet'
  }
  return metric.current === metric.previous
    ? 'Same as the period before'
    : `${metric.previous.toLocaleString('en-CA')} in the period before`
}

/**
 * Reach and orders for the chef's kitchen (mobile's cook dashboard). Views come
 * from `get_my_reach_dashboard` (daily counters, read in the browser); orders,
 * order value and the most ordered dishes come from the kitchen's own orders.
 */
function Analytics() {
  const orders = Route.useLoaderData()
  const { days } = Route.useLoaderDeps()
  const navigate = useNavigate({ from: Route.fullPath })
  const { kitchen } = cookRoute.useLoaderData()
  const reach = useRemote(
    () => fetchReachDashboard(days),
    `reach-${days}`,
    kitchen !== null,
  )
  const period = days === 7 ? 'last 7 days' : 'last 30 days'

  const now = Date.now()
  const start = now - days * DAY_MS
  const current = orders.filter(
    (o) => counts(o) && Date.parse(o.createdAt) >= start,
  )
  const previous = orders.filter(
    (o) => counts(o) && Date.parse(o.createdAt) < start,
  )
  const value = (list: Order[]) => list.reduce((sum, o) => sum + o.total, 0)
  const currentValue = value(current)
  const perDay = Array.from({ length: days }, (_, i) => {
    const dayStart = start + i * DAY_MS
    return current.filter((o) => {
      const t = Date.parse(o.createdAt)
      return t >= dayStart && t < dayStart + DAY_MS
    }).length
  })

  const profileViews = reach.data?.profileViews
  const conversion =
    profileViews && profileViews.current > 0
      ? current.length / profileViews.current
      : null

  return (
    <>
      <PageHeader
        title="Analytics"
        description="How many people found your kitchen, and what they ordered. A view counts once per device, kitchen or dish, and day."
        actions={
          <SegmentTabs
            label="Period"
            value={String(days)}
            onChange={(v) =>
              void navigate({
                search: v === '30' ? { days: 30 } : {},
                replace: true,
              })
            }
            options={[
              { value: '7', label: 'Last 7 days' },
              { value: '30', label: 'Last 30 days' },
            ]}
          />
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<EyeIcon size={20} weight="fill" className="text-info" />}
          label="Profile views"
          value={
            profileViews ? profileViews.current.toLocaleString('en-CA') : '-'
          }
          delta={
            profileViews
              ? change(profileViews.current, profileViews.previous)
              : undefined
          }
          caption={
            profileViews
              ? reachCaption(profileViews, period)
              : reach.error
                ? 'Views are unavailable right now'
                : 'Loading views'
          }
        />
        <StatCard
          icon={
            <ForkKnifeIcon size={20} weight="fill" className="text-brand" />
          }
          label="Dish views"
          value={
            reach.data
              ? reach.data.dishViews.current.toLocaleString('en-CA')
              : '-'
          }
          delta={
            reach.data
              ? change(
                  reach.data.dishViews.current,
                  reach.data.dishViews.previous,
                )
              : undefined
          }
          caption={
            reach.data
              ? reachCaption(reach.data.dishViews, period)
              : reach.error
                ? 'Views are unavailable right now'
                : 'Loading views'
          }
        />
        <StatCard
          icon={
            <ReceiptIcon size={20} weight="fill" className="text-positive" />
          }
          label="Orders"
          value={String(current.length)}
          delta={change(current.length, previous.length)}
          caption={
            conversion !== null
              ? `${Math.round(conversion * 1000) / 10}% of profile views`
              : 'Excluding declined and cancelled'
          }
          visual={
            <BarSpark
              label={`Orders per day, ${period}`}
              values={perDay}
              highlightFrom={days - 1}
            />
          }
        />
        <StatCard
          icon={<WalletIcon size={20} weight="fill" className="text-accent" />}
          label="Order value"
          value={formatPrice(currentValue)}
          delta={change(currentValue, value(previous))}
          caption={
            current.length
              ? `${formatPrice(Math.round(currentValue / current.length))} per order`
              : 'No orders yet'
          }
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <MostOrdered orders={current} period={period} />
        <MostViewed
          dishes={reach.data?.popularDishes ?? null}
          error={reach.error}
          period={period}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <RecentReach activity={reach.data?.recentReach ?? []} />
        <Card className="p-5">
          <CardHeader
            icon={<StarIcon size={18} className="text-fg-muted" />}
            title="Rating"
          />
          <p className="mt-4 font-display text-4xl font-semibold tracking-tight text-fg">
            {kitchen && kitchen.ratingCount > 0
              ? kitchen.rating.toFixed(1)
              : '-'}
          </p>
          <p className="mt-1 text-sm text-fg-muted">
            {kitchen?.ratingCount ?? 0}{' '}
            {kitchen?.ratingCount === 1 ? 'rating' : 'ratings'}, all time
          </p>
          <div className="mt-4">
            <Meter
              label="Rating out of 5"
              value={(kitchen?.rating ?? 0) / 5}
              tone="positive"
            />
          </div>
        </Card>
      </div>
    </>
  )
}

/** Dishes by quantity ordered in the period, from the orders themselves. */
function MostOrdered({ orders, period }: { orders: Order[]; period: string }) {
  const byDish = new Map<string, { name: string; qty: number; value: number }>()
  for (const order of orders) {
    for (const item of order.items) {
      const key = item.dishId ?? `name:${item.name}`
      const line = byDish.get(key) ?? { name: item.name, qty: 0, value: 0 }
      line.qty += item.quantity
      line.value += item.lineTotal
      byDish.set(key, line)
    }
  }
  const lines = [...byDish.entries()]
    .map(([id, l]) => ({ id, ...l }))
    .sort((a, b) => b.qty - a.qty || b.value - a.value)
    .slice(0, 6)
  const total = [...byDish.values()].reduce((n, l) => n + l.qty, 0)

  return (
    <Card className="p-5">
      <CardHeader
        icon={<ReceiptIcon size={18} className="text-fg-muted" />}
        title="Most ordered"
        action={
          <span className="text-sm text-fg-muted tabular-nums">
            {total} {total === 1 ? 'dish' : 'dishes'} sold
          </span>
        }
      />
      {lines.length === 0 ? (
        <p className="mt-4 text-sm text-fg-muted">No orders in the {period}.</p>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {lines.map((d) => (
            <li
              key={d.id}
              className="flex flex-col items-center gap-3 rounded-tile border border-line bg-surface px-3 py-4 text-center"
            >
              <Ring
                value={total ? d.qty / total : 0}
                size={72}
                label={`${d.name}, share of dishes sold`}
              />
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-medium text-fg">
                  {d.name}
                </p>
                <p className="mt-1 text-xs text-fg-muted tabular-nums">
                  {d.qty} sold, {formatPrice(d.value)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function MostViewed({
  dishes,
  error,
  period,
}: {
  dishes: { id: string; name: string; views: number }[] | null
  error: string | null
  period: string
}) {
  const top = dishes?.[0]?.views ?? 0
  return (
    <Card className="p-5">
      <CardHeader
        icon={<EyeIcon size={18} className="text-fg-muted" />}
        title="Most viewed dishes"
      />
      {!dishes ? (
        <p className="mt-4 text-sm text-fg-muted">
          {error ? 'Views are unavailable right now.' : 'Loading views...'}
        </p>
      ) : dishes.length === 0 ? (
        <p className="mt-4 text-sm text-fg-muted">
          No dish views in the {period}.
        </p>
      ) : (
        <ol className="mt-4 flex flex-col gap-3">
          {dishes.map((d, i) => (
            <li key={d.id} className="flex items-center gap-3 text-sm">
              <span className="w-5 text-right text-xs text-fg-subtle tabular-nums">
                {i + 1}
              </span>
              <span className="w-36 min-w-0 truncate text-fg sm:w-48">
                {d.name}
              </span>
              <span className="flex-1">
                <Meter
                  size="sm"
                  label={`${d.name}, ${d.views} views`}
                  value={top ? d.views / top : 0}
                  tone="info"
                />
              </span>
              <span className="w-10 text-right text-xs text-fg-muted tabular-nums">
                {d.views}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function dayLabel(day: string): string {
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - DAY_MS).toISOString().slice(0, 10)
  return day === today ? 'Today' : day === yesterday ? 'Yesterday' : day
}

/** Today's and yesterday's view counters (mobile's recent activity). */
function RecentReach({ activity }: { activity: ReachActivity[] }) {
  return (
    <Card className="p-5">
      <CardHeader
        icon={<ChartLineUpIcon size={18} className="text-fg-muted" />}
        title="Recent views"
      />
      {activity.length === 0 ? (
        <p className="mt-4 text-sm text-fg-muted">
          No views today or yesterday yet.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {activity.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5 text-sm">
              {a.kind === 'profile' ? (
                <EyeIcon size={16} className="shrink-0 text-info" />
              ) : (
                <ForkKnifeIcon size={16} className="shrink-0 text-brand" />
              )}
              <span className="min-w-0 flex-1 truncate text-fg">
                {a.kind === 'profile'
                  ? 'Kitchen profile'
                  : (a.dishName ?? 'Menu item')}
              </span>
              <span className="text-xs text-fg-muted">{dayLabel(a.day)}</span>
              <span className="w-16 text-right font-medium text-fg tabular-nums">
                {a.views} {a.views === 1 ? 'view' : 'views'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
