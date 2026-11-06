import { Link, createFileRoute } from '@tanstack/react-router'
import { CheckCircleIcon, CircleDashedIcon } from '@phosphor-icons/react'
import { Card } from '#/components/ui/Card'
import { Meter } from '#/components/ui/StatCard'

export const Route = createFileRoute('/cook/settings/status')({
  component: Status,
})

// TODO(data): port lib/account-status.ts (checklist from profiles, kitchens, kitchen_reviews).
const CHECKS = [
  { label: 'Kitchen name and description', done: true, to: '/cook/kitchen' },
  { label: 'Cover photo', done: true, to: '/cook/kitchen/photos' },
  { label: 'Opening hours', done: true, to: '/cook/kitchen/hours' },
  { label: 'At least 3 dishes available', done: true, to: '/cook/menu' },
  {
    label: 'Pickup address and e-Transfer email',
    done: false,
    to: '/cook/kitchen/payment',
  },
  { label: 'First review received', done: true, to: '/cook/reviews' },
]

function Status() {
  const done = CHECKS.filter((c) => c.done).length
  return (
    <Card className="p-5">
      <h2 className="font-semibold text-fg">Your kitchen is live</h2>
      <p className="mt-1 text-sm text-fg-muted">
        {done} of {CHECKS.length} steps complete. Finish the rest to get more
        orders.
      </p>
      <div className="mt-4">
        <Meter
          size="sm"
          label="Setup progress"
          value={done / CHECKS.length}
          tone="positive"
        />
      </div>
      <ul className="mt-5 divide-y divide-line">
        {CHECKS.map((c) => (
          <li key={c.label}>
            <Link
              to={c.to}
              className="flex items-center gap-3 py-3 text-sm hover:text-brand"
            >
              {c.done ? (
                <CheckCircleIcon
                  size={18}
                  weight="fill"
                  className="text-positive"
                />
              ) : (
                <CircleDashedIcon size={18} className="text-fg-subtle" />
              )}
              <span
                className={c.done ? 'text-fg-muted' : 'font-medium text-fg'}
              >
                {c.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
