import { Link, createFileRoute } from '@tanstack/react-router'
import {
  CheckCircleIcon,
  CopyIcon,
  GiftIcon,
  LockSimpleIcon,
  RankingIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card, CardHeader } from '#/components/ui/Card'
import { Button, ButtonLink } from '#/components/ui/Button'
import { Badge } from '#/components/ui/Badge'
import { Meter, StatCard } from '#/components/ui/StatCard'
import { formatDate } from '#/components/domain'
import { cx } from '#/lib/cx'
import { pointsSummary } from '#/lib/mock'

export const Route = createFileRoute('/cook/challenge')({
  component: Challenge,
})

// TODO(data): rpc get_my_points. Tier rules mirror VOUCHER_TIERS in HomeCookVenture/src/lib/kitchen-points.ts.
function Challenge() {
  const p = pointsSummary
  return (
    <>
      <PageHeader
        title="Kitchen challenge"
        description="Earn points for completed orders, fast replies and good reviews. Reach a tier to unlock an Uber voucher."
        actions={
          <ButtonLink
            to="/cook/leaderboard"
            variant="secondary"
            icon={<RankingIcon size={16} />}
          >
            Leaderboard
          </ButtonLink>
        }
      />
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={<GiftIcon size={20} weight="fill" className="text-brand" />}
          label="Total points"
          value={p.total.toLocaleString('en-CA')}
          caption={`+${p.month} this month`}
        />
        <StatCard
          icon={<RankingIcon size={20} weight="fill" className="text-info" />}
          label="This month's rank"
          value={`#${p.rank}`}
          caption="Across all kitchens"
        />
        <Card className="flex flex-col gap-4 p-5">
          <CardHeader
            icon={
              <UsersThreeIcon
                size={20}
                weight="fill"
                className="text-positive"
              />
            }
            title="Refer a cook or customer"
          />
          <div className="flex items-center gap-2 rounded-tile border border-dashed border-line-strong px-3 py-2.5">
            <code className="flex-1 font-display text-lg font-semibold tracking-wider text-fg">
              {p.referralCode}
            </code>
            <Button
              size="sm"
              variant="secondary"
              icon={<CopyIcon size={14} />}
              onClick={() => void navigator.clipboard.writeText(p.referralCode)}
            >
              Copy
            </Button>
          </div>
          <p className="text-sm text-fg-muted">
            {p.referrals.invited} signed up, {p.referrals.active} active. Up to
            200 referral points a month.
          </p>
        </Card>
      </div>

      <h2 className="mt-8 mb-4 font-display text-lg font-semibold tracking-tight text-fg">
        Voucher tiers
      </h2>
      <div className="grid gap-3 md:grid-cols-3">
        {p.tiers.map((t) => (
          <Card
            key={t.name}
            className={cx('p-5', !t.reached && 'border-dashed')}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-fg">{t.name}</h3>
              {t.reached ? (
                <Badge tone="positive">
                  <CheckCircleIcon size={13} weight="fill" className="mr-1" />
                  Reached
                </Badge>
              ) : (
                <Badge>
                  <LockSimpleIcon size={12} className="mr-1" />
                  Locked
                </Badge>
              )}
            </div>
            <p className="mt-3 font-display text-2xl font-semibold text-fg tabular-nums">
              {t.points.toLocaleString('en-CA')} pts
            </p>
            <p className="mt-1 text-sm text-fg-muted">Plus {t.gate}</p>
            <div className="mt-4">
              <Meter
                size="sm"
                label={`Progress to ${t.name}`}
                value={p.total / t.points}
                tone={t.reached ? 'positive' : 'brand'}
              />
            </div>
            <p className="mt-3 text-sm font-medium text-fg">{t.reward}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-8 p-5">
        <CardHeader
          title="Recent points"
          action={
            <Link
              to="/cook/leaderboard"
              className="text-sm font-medium text-brand"
            >
              See standings
            </Link>
          }
        />
        <ul className="mt-3 divide-y divide-line">
          {p.events.map((e) => (
            <li key={e.label} className="flex items-center gap-3 py-3 text-sm">
              <span className="flex-1 text-fg">{e.label}</span>
              <span className="text-xs text-fg-subtle">{formatDate(e.at)}</span>
              <span
                className={cx(
                  'w-12 text-right font-semibold tabular-nums',
                  e.points < 0 ? 'text-negative' : 'text-positive',
                )}
              >
                {e.points > 0 ? '+' : ''}
                {e.points}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
