import { createFileRoute } from '@tanstack/react-router'
import {
  EyeIcon,
  ForkKnifeIcon,
  ReceiptIcon,
  StarIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card, CardHeader } from '#/components/ui/Card'
import { BarSpark, Meter, StatCard } from '#/components/ui/StatCard'
import { formatPrice } from '#/lib/format'
import { dishesFor, myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/analytics')({
  component: Analytics,
})

// TODO(data): rpc get_my_reach_dashboard (profile/menu/dish views, popular dishes, ranking, rating).
function Analytics() {
  const popular = dishesFor(myKitchen.id)
    .map((d, i) => ({ ...d, orders: [42, 37, 18, 29, 11][i] ?? 5 }))
    .sort((a, b) => b.orders - a.orders)
  const top = popular[0]?.orders ?? 1
  return (
    <>
      <PageHeader
        title="Analytics"
        description="Last 30 days. Views are counted when customers open your kitchen or a dish."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<EyeIcon size={20} weight="fill" className="text-info" />}
          label="Profile views"
          value="1,284"
          delta={14.6}
          visual={
            <BarSpark
              label="Daily profile views"
              values={[22, 30, 28, 41, 35, 52, 47, 39, 44, 58, 61, 49, 66, 72]}
              highlightFrom={10}
            />
          }
        />
        <StatCard
          icon={
            <ForkKnifeIcon size={20} weight="fill" className="text-brand" />
          }
          label="Menu views"
          value="863"
          delta={6.1}
          visual={
            <BarSpark
              label="Daily menu views"
              values={[18, 21, 19, 26, 24, 31, 29, 27, 33, 35, 30, 38, 41, 37]}
              highlightFrom={10}
            />
          }
        />
        <StatCard
          icon={
            <ReceiptIcon size={20} weight="fill" className="text-positive" />
          }
          label="Orders"
          value="137"
          caption="10.7% of profile views"
          delta={3.4}
        />
        <StatCard
          icon={<StarIcon size={20} weight="fill" className="text-accent" />}
          label="Rating"
          value={myKitchen.rating.toFixed(1)}
          caption={`${myKitchen.ratingCount} reviews`}
        />
      </div>
      <Card className="mt-6 p-5">
        <CardHeader title="Popular dishes" />
        <ul className="mt-4 flex flex-col gap-4">
          {popular.map((d) => (
            <li
              key={d.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5"
            >
              <span className="truncate text-sm font-medium text-fg">
                {d.name}
              </span>
              <span className="text-sm text-fg-muted tabular-nums">
                {d.orders} orders, {formatPrice(d.orders * d.price)}
              </span>
              <div className="col-span-2">
                <Meter
                  size="sm"
                  label={`${d.name} share of orders`}
                  value={d.orders / top}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
