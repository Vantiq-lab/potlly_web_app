import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { CopyIcon } from '@phosphor-icons/react'
import { Card } from '#/components/ui/Card'
import {
  SaveBar,
  useKitchenSave,
  useMyKitchen,
} from '#/components/cook/KitchenForm'
import { WEEKDAYS, isValidOperatingHours } from '#/lib/operating-hours'
import type { DayHours, DayKey, OperatingHours } from '#/lib/operating-hours'
import { updateKitchen } from '#/lib/kitchen-client'
import type { Kitchen } from '#/lib/catalog'

export const Route = createFileRoute('/cook/kitchen/hours')({
  component: Hours,
})

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

function Hours() {
  const kitchen = useMyKitchen()
  if (!kitchen) return null
  return <HoursForm key={kitchen.id} kitchen={kitchen} />
}

/** Mirrors mobile cook/kitchen/hours.tsx. Saved to kitchens.operating_hours. */
function HoursForm({ kitchen }: { kitchen: Kitchen }) {
  const [hours, setHours] = useState<OperatingHours>(kitchen.operatingHours)
  const { saving, error, save } = useKitchenSave()

  const timesValid = WEEKDAYS.every(
    ({ key }) =>
      hours[key].closed ||
      (TIME_RE.test(hours[key].open) && TIME_RE.test(hours[key].close)),
  )
  const valid = timesValid && isValidOperatingHours(hours)

  function setDay(key: DayKey, patch: Partial<DayHours>) {
    setHours((current) => ({
      ...current,
      [key]: { ...current[key], ...patch },
    }))
  }

  function copyMondayToAll() {
    setHours((current) => {
      const next = { ...current }
      WEEKDAYS.forEach(({ key }) => {
        next[key] = { ...current.mon }
      })
      return next
    })
  }

  function onSave() {
    if (!valid) return
    void save(
      () => updateKitchen(kitchen.id, { operatingHours: hours }),
      'Operating hours saved',
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">
        The days and times you take orders. Hours are in{' '}
        <span className="font-medium text-fg">
          {kitchen.timezone.replace('_', ' ')}
        </span>
        , which you can change on the{' '}
        <Link to="/cook/kitchen/ordering" className="font-medium text-brand">
          Ordering
        </Link>{' '}
        tab.
      </p>
      <Card className="divide-y divide-line">
        {WEEKDAYS.map(({ key, label }) => {
          const day = hours[key]
          return (
            <div
              key={key}
              className="flex flex-wrap items-center gap-3 px-5 py-3"
            >
              <label className="flex w-36 items-center gap-2 text-sm font-medium text-fg">
                <input
                  type="checkbox"
                  checked={!day.closed}
                  onChange={() => setDay(key, { closed: !day.closed })}
                  className="size-4 accent-[var(--brand)]"
                />
                {label}
              </label>
              {day.closed ? (
                <span className="text-sm text-fg-subtle">Closed</span>
              ) : (
                <span className="flex items-center gap-2 text-sm text-fg-muted">
                  <input
                    aria-label={`${label} opens`}
                    type="time"
                    value={day.open}
                    onChange={(e) => setDay(key, { open: e.target.value })}
                    className="h-9 rounded-control border border-line bg-surface px-2 text-fg"
                  />
                  to
                  <input
                    aria-label={`${label} closes`}
                    type="time"
                    value={day.close}
                    onChange={(e) => setDay(key, { close: e.target.value })}
                    className="h-9 rounded-control border border-line bg-surface px-2 text-fg"
                  />
                </span>
              )}
            </div>
          )
        })}
      </Card>
      <button
        type="button"
        onClick={copyMondayToAll}
        className="flex items-center gap-1.5 self-start text-sm font-medium text-brand hover:underline"
      >
        <CopyIcon size={16} />
        Copy Monday to all days
      </button>
      {!valid ? (
        <p className="text-sm text-negative">
          Closing time must be after opening time on every open day.
        </p>
      ) : null}
      <SaveBar
        saving={saving}
        error={error}
        disabled={!valid}
        onSave={onSave}
      />
    </div>
  )
}
