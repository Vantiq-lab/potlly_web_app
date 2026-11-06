import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { timezoneForArea } from '#/lib/ordering-schedule'
import { myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/kitchen/hours')({
  component: Hours,
})

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

// TODO(data): kitchens.operating_hours. The timezone is derived from kitchens.area (not edited here).
function Hours() {
  const [open, setOpen] = useState<boolean[]>([
    false,
    true,
    true,
    true,
    true,
    true,
    true,
  ])
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">
        Hours are in{' '}
        <span className="font-medium text-fg">
          {timezoneForArea(myKitchen.area).replace('_', ' ')}
        </span>
        , set from your kitchen's location on the{' '}
        <Link to="/cook/kitchen" className="font-medium text-brand">
          Profile
        </Link>{' '}
        tab.
      </p>
      <Card className="divide-y divide-line">
        {DAYS.map((day, i) => (
          <div
            key={day}
            className="flex flex-wrap items-center gap-3 px-5 py-3"
          >
            <label className="flex w-36 items-center gap-2 text-sm font-medium text-fg">
              <input
                type="checkbox"
                checked={open[i]}
                onChange={() =>
                  setOpen((o) => o.map((v, j) => (j === i ? !v : v)))
                }
                className="size-4 accent-[var(--brand)]"
              />
              {day}
            </label>
            {open[i] ? (
              <span className="flex items-center gap-2 text-sm text-fg-muted">
                <input
                  aria-label={`${day} opens`}
                  type="time"
                  defaultValue="11:00"
                  className="h-9 rounded-control border border-line bg-surface px-2 text-fg"
                />
                to
                <input
                  aria-label={`${day} closes`}
                  type="time"
                  defaultValue="20:00"
                  className="h-9 rounded-control border border-line bg-surface px-2 text-fg"
                />
              </span>
            ) : (
              <span className="text-sm text-fg-subtle">Closed</span>
            )}
          </div>
        ))}
      </Card>
    </div>
  )
}
