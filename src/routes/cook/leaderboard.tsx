import { useState } from 'react'
import { Link, createFileRoute, getRouteApi } from '@tanstack/react-router'
import { ArrowUpIcon, TrophyIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { SegmentTabs } from '#/components/ui/Tabs'
import { cx } from '#/lib/cx'
import { monthName } from '#/lib/kitchen-points'
import type { LeaderboardEntry, LeaderboardScope } from '#/lib/kitchen-points'
import { useLeaderboard } from '#/lib/kitchen-points-client'

export const Route = createFileRoute('/cook/leaderboard')({
  head: () => ({ meta: [{ title: 'Leaderboard | Potlly' }] }),
  component: Leaderboard,
})

const cookRoute = getRouteApi('/cook')

/** "Toronto" from "Toronto, ON"; null when the kitchen has no area yet. */
function cityOf(area: string | undefined): string | null {
  const city = area?.split(',')[0]?.trim()
  return city ? city : null
}

/** Whole days left in the month a season starting `seasonStart` covers. */
function daysLeft(seasonStart: string): number | null {
  const [year, month] = seasonStart.split('-').map(Number)
  if (!year || !month) return null
  const end = new Date(year, month, 1).getTime()
  return Math.max(0, Math.ceil((end - Date.now()) / 86_400_000))
}

/**
 * This month's top 10 kitchens by challenge points, in the kitchen's city or
 * all of Canada, with the cook's own place pinned below when they're outside
 * it (mobile's cook/leaderboard.tsx, `get_points_leaderboard`).
 */
function Leaderboard() {
  const { kitchen } = cookRoute.useLoaderData()
  const city = cityOf(kitchen?.area)
  const [scope, setScope] = useState<LeaderboardScope>(city ? 'city' : 'canada')
  const { data: board, error, loading, reload } = useLeaderboard(scope)

  const month = board ? monthName(board.seasonStart) : 'This month'
  const left = board ? daysLeft(board.seasonStart) : null
  const me = board?.me
  const inTop = board?.entries.some((e) => e.isMe) ?? false
  const myRank = me?.rank ?? null
  const pinned: LeaderboardEntry | null =
    board && me && myRank !== null && !inTop && kitchen
      ? {
          rank: myRank,
          kitchenId: kitchen.id,
          name: kitchen.name,
          imageUrl: kitchen.imageUrl || null,
          area: kitchen.area,
          points: me.points,
          orders: 0,
          isMe: true,
        }
      : null
  const scopeLabel = scope === 'city' && city ? city : 'Canada'

  return (
    <>
      <PageHeader
        title="Leaderboard"
        description="Top kitchens by challenge points this month. Standings move as orders complete."
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <SegmentTabs
          label="Scope"
          value={scope}
          onChange={setScope}
          options={[
            ...(city ? [{ value: 'city' as const, label: city }] : []),
            { value: 'canada' as const, label: 'All of Canada' },
          ]}
        />
        <p className="text-sm text-fg-muted">
          <span className="font-semibold text-fg">{month}, top 10</span>
          {left !== null ? `. ${left} ${left === 1 ? 'day' : 'days'} left` : ''}
        </p>
      </div>

      {!board && loading ? (
        <p className="py-16 text-center text-sm text-fg-muted">
          Loading the leaderboard...
        </p>
      ) : !board ? (
        <Card className="p-8 text-center">
          <p className="font-medium text-fg">Couldn't load the leaderboard</p>
          <p className="mt-1 text-sm text-fg-muted">
            {error ?? 'Check your connection and try again.'}
          </p>
          <Button className="mt-4" onClick={reload}>
            Try again
          </Button>
        </Card>
      ) : board.entries.length === 0 ? (
        <Card className="p-8 text-center">
          <TrophyIcon size={28} className="mx-auto text-fg-subtle" />
          <p className="mt-2 font-medium text-fg">
            No one is ranked in {scopeLabel} yet
          </p>
          <p className="mt-1 text-sm text-fg-muted">
            Complete an order or finish your setup to be the first on the{' '}
            {month} board.
          </p>
        </Card>
      ) : (
        <>
          <Card className="overflow-hidden">
            <ol className="divide-y divide-line">
              {board.entries.map((entry) => (
                <Row key={entry.kitchenId} entry={entry} />
              ))}
            </ol>
          </Card>

          {pinned && me ? (
            <>
              <p className="my-3 flex items-center gap-3 text-xs text-fg-muted">
                <span className="h-px flex-1 bg-line" />
                {Math.max(0, pinned.rank - 11)} kitchens between
                <span className="h-px flex-1 bg-line" />
              </p>
              <Card className="overflow-hidden">
                <ol>
                  <Row entry={pinned} />
                </ol>
              </Card>
              {me.gap !== null && me.rankAbove !== null ? (
                <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-fg">
                  <ArrowUpIcon size={16} className="text-positive" />
                  {me.gap} {me.gap === 1 ? 'pt' : 'pts'} behind #{me.rankAbove}
                </p>
              ) : null}
            </>
          ) : null}

          {!pinned && myRank === null ? (
            <p className="mt-3 text-sm text-fg-muted">
              You're not ranked yet. Earn your first points this month to join
              the board.
            </p>
          ) : null}
        </>
      )}

      <p className="mt-6 text-sm text-fg-muted">
        Points come from completed orders, fast replies, good reviews and
        referrals.{' '}
        <Link to="/cook/challenge" className="font-medium text-brand">
          See how you earn them
        </Link>
      </p>
    </>
  )
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')
}

function Row({ entry }: { entry: LeaderboardEntry }) {
  return (
    <li
      className={cx(
        'flex items-center gap-4 px-5 py-3.5',
        entry.isMe && 'bg-brand-soft',
      )}
    >
      <span
        className={cx(
          'flex size-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold tabular-nums',
          entry.rank <= 3
            ? 'bg-accent text-black'
            : 'bg-surface-hover text-fg-muted',
        )}
      >
        {entry.rank}
      </span>
      {entry.imageUrl ? (
        <img
          src={entry.imageUrl}
          alt=""
          className="size-10 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-hover text-sm font-semibold text-fg-muted">
          {initials(entry.name)}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-fg">
          {entry.name}
          {entry.isMe ? ' (you)' : ''}
        </span>
        <span className="block truncate text-xs text-fg-muted">
          {[
            entry.area,
            entry.isMe && entry.orders === 0
              ? ''
              : `${entry.orders} ${entry.orders === 1 ? 'order' : 'orders'}`,
          ]
            .filter(Boolean)
            .join(', ')}
        </span>
      </span>
      <span className="text-right">
        <span className="block font-semibold text-fg tabular-nums">
          {entry.points.toLocaleString('en-CA')}
        </span>
        <span className="block text-xs text-fg-muted">pts</span>
      </span>
    </li>
  )
}
