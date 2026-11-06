import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { SegmentTabs } from '#/components/ui/Tabs'
import { cx } from '#/lib/cx'
import { leaderboard } from '#/lib/mock'

export const Route = createFileRoute('/cook/leaderboard')({
  component: Leaderboard,
})

// TODO(data): rpc get_points_leaderboard({ p_scope: 'city' | 'canada', p_season: date | null }) -> top 10 + caller's place.
function Leaderboard() {
  const [scope, setScope] = useState<'canada' | 'city'>('canada')
  const [season, setSeason] = useState<'month' | 'all'>('month')
  return (
    <>
      <PageHeader
        title="Leaderboard"
        description="Top kitchens by challenge points. Standings refresh as orders complete."
      />
      <div className="mb-4 flex flex-wrap gap-4 border-b border-line pb-4">
        <SegmentTabs
          label="Scope"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'canada', label: 'All of Canada' },
            { value: 'city', label: 'Toronto' },
          ]}
        />
        <SegmentTabs
          label="Season"
          value={season}
          onChange={setSeason}
          options={[
            { value: 'month', label: 'November' },
            { value: 'all', label: 'All time' },
          ]}
        />
      </div>
      <Card className="overflow-hidden">
        <ol className="divide-y divide-line">
          {leaderboard.map((row) => (
            <li
              key={row.rank}
              className={cx(
                'flex items-center gap-4 px-5 py-3.5',
                row.isMe && 'bg-brand-soft',
              )}
            >
              <span
                className={cx(
                  'flex size-8 items-center justify-center rounded-full font-display text-sm font-semibold tabular-nums',
                  row.rank <= 3
                    ? 'bg-accent text-black'
                    : 'bg-surface-hover text-fg-muted',
                )}
              >
                {row.rank}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-fg">
                  {row.kitchen}
                  {row.isMe ? ' (you)' : ''}
                </span>
                <span className="block text-xs text-fg-muted">{row.area}</span>
              </span>
              <span className="font-semibold text-fg tabular-nums">
                {row.points.toLocaleString('en-CA')}
              </span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  )
}
