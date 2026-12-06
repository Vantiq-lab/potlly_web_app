import { useMemo, useState } from 'react'
import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { StorefrontIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { FormError } from '#/components/ui/FormError'
import {
  ChoiceGroup,
  SelectField,
  TextArea,
  TextField,
} from '#/components/ui/Field'
import { OCCASION_ICONS } from '#/components/requests/RequestParts'
import {
  EVENT_TIMES,
  FULFILLMENT_LABELS,
  OCCASIONS,
  eventDays,
  eventInstant,
  eventSlotOpen,
  eventTimeLabel,
  timezoneForCity,
} from '#/lib/custom-requests'
import type { Occasion, RequestFulfillment } from '#/lib/custom-requests'
import { createCustomRequest } from '#/lib/custom-requests-client'
import { AREAS, PROVINCES } from '#/lib/catalog-constants'
import { fetchKitchen } from '#/lib/catalog-server'
import { centsFromInput, sanitizePriceInput } from '#/lib/format'
import { requireSession } from '#/lib/session'
import { useArea } from '#/lib/useCatalog'
import { cx } from '#/lib/cx'

export const Route = createFileRoute('/_store/requests/new')({
  validateSearch: (s: Record<string, unknown>): { kitchen?: string } => ({
    kitchen: typeof s.kitchen === 'string' ? s.kitchen : undefined,
  }),
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loaderDeps: ({ search }) => ({ kitchen: search.kitchen }),
  loader: async ({ deps }) => {
    if (!deps.kitchen) return { kitchen: null }
    const page = await fetchKitchen({ data: deps.kitchen })
    return {
      kitchen: page
        ? {
            id: page.kitchen.id,
            name: page.kitchen.name,
            area: page.kitchen.area,
          }
        : null,
    }
  },
  head: () => ({ meta: [{ title: 'Custom request | Potlly' }] }),
  component: NewRequest,
})

const GUEST_PRESETS = ['10', '20', '30', '50', '75', '100']

/**
 * Mirrors mobile (customer)/requests/new.tsx: to one kitchen (`?kitchen=<id>`)
 * or, by default, open to cooks in the chosen city. No contact details here;
 * they're given when the customer accepts a quote.
 */
function NewRequest() {
  const { kitchen } = Route.useLoaderData()
  const area = useArea()
  const navigate = useNavigate()
  const router = useRouter()

  // A request to one kitchen defaults to its city; otherwise the customer's.
  const kitchenCity = kitchen
    ? AREAS.find((a) => kitchen.area.startsWith(a.name))?.name
    : undefined
  const [city, setCity] = useState(kitchenCity ?? area.name)
  const [toKitchen, setToKitchen] = useState(Boolean(kitchen))
  const [occasion, setOccasion] = useState<Occasion | null>(null)
  const timezone = timezoneForCity(city)
  // Fixed for the visit; the server re-checks the notice anyway.
  const [now] = useState(() => new Date())
  const days = useMemo(() => eventDays(timezone, now), [timezone, now])
  const [dayKey, setDayKey] = useState('')
  const [minutes, setMinutes] = useState('')
  const [guests, setGuests] = useState('')
  const [dishes, setDishes] = useState('')
  const [budgetMin, setBudgetMin] = useState('')
  const [budgetMax, setBudgetMax] = useState('')
  const [fulfillment, setFulfillment] = useState<RequestFulfillment>('either')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const day = days.find((d) => d.key === dayKey) ?? null
  const eventAt =
    day && minutes !== '' ? eventInstant(day, Number(minutes), timezone) : null
  const guestCount = Number.parseInt(guests, 10)
  const min = budgetMin ? centsFromInput(budgetMin) : null
  const max = budgetMax ? centsFromInput(budgetMax) : null

  const problems = {
    occasion: !occasion ? 'Choose the occasion' : null,
    when: !eventAt ? 'Choose the date and time' : null,
    guests:
      !Number.isFinite(guestCount) || guestCount < 1 || guestCount > 1000
        ? 'Enter between 1 and 1000 guests'
        : null,
    dishes: !dishes.trim() ? "Tell cooks what you'd like" : null,
    budget:
      min === undefined || max === undefined
        ? 'Enter the budget in dollars'
        : min != null && max != null && min > max
          ? 'The "from" amount is above the "to" amount'
          : null,
  }
  const firstProblem = Object.values(problems).find(Boolean) ?? null
  const show = (p: string | null) => (showErrors && p ? p : undefined)
  const sendLabel =
    toKitchen && kitchen
      ? `Send to ${kitchen.name}`
      : `Send to cooks in ${city}`

  async function onSubmit() {
    if (firstProblem || !occasion || !eventAt) {
      setShowErrors(true)
      setError(firstProblem ?? 'Fill in the request first')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const id = await createCustomRequest({
        kitchenId: toKitchen && kitchen ? kitchen.id : null,
        city,
        timezone,
        occasion,
        eventAt,
        guests: guestCount,
        dishes,
        budgetMin: min ?? null,
        budgetMax: max ?? null,
        fulfillment,
        notes,
      })
      toast.success(
        toKitchen && kitchen
          ? `Sent to ${kitchen.name}`
          : `Sent to cooks in ${city}`,
      )
      await router.invalidate()
      await navigate({ to: '/requests/$id', params: { id } })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send your request',
      )
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Get food for your gathering"
        description="Tell cooks what you need. They'll send you quotes, and you choose the one you like. Your name and contact details are only shared with the cook you book."
      />
      <div className="flex flex-col gap-4">
        {kitchen ? (
          <Card className="p-5">
            <ChoiceGroup
              label="Send to"
              value={toKitchen ? 'kitchen' : 'open'}
              onChange={(v) => setToKitchen(v === 'kitchen')}
              options={[
                {
                  value: 'kitchen',
                  label: kitchen.name,
                  description: 'Only this kitchen sees it',
                },
                {
                  value: 'open',
                  label: `Any cook in ${city}`,
                  description: 'More quotes to compare',
                },
              ]}
            />
          </Card>
        ) : null}

        <Card className="flex flex-col gap-5 p-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-[13px] font-medium text-fg">
              Occasion
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {OCCASIONS.map((o) => {
                const OccasionIcon = OCCASION_ICONS[o.value]
                const selected = occasion === o.value
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setOccasion(o.value)}
                    className={cx(
                      'flex items-center gap-2 rounded-tile border px-3 py-2.5 text-left text-sm font-medium transition-colors duration-200',
                      selected
                        ? 'border-brand bg-brand-soft text-fg'
                        : 'border-line bg-surface text-fg hover:border-line-strong',
                    )}
                  >
                    <OccasionIcon
                      size={18}
                      className={selected ? 'text-brand' : 'text-fg-muted'}
                    />
                    {o.label}
                  </button>
                )
              })}
            </div>
            {show(problems.occasion) ? (
              <p className="text-xs text-negative">{problems.occasion}</p>
            ) : null}
          </fieldset>

          <div className="flex flex-col gap-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Date"
                type="date"
                min={days[0]?.key}
                max={days[days.length - 1]?.key}
                value={dayKey}
                onChange={(e) => {
                  setDayKey(e.target.value)
                  setMinutes('')
                }}
              />
              <SelectField
                label="Food ready by"
                value={minutes}
                disabled={!day}
                onChange={(e) => setMinutes(e.target.value)}
              >
                <option value="">
                  {day ? 'Choose a time' : 'Pick a date first'}
                </option>
                {day
                  ? EVENT_TIMES.map((m) => (
                      <option
                        key={m}
                        value={m}
                        disabled={
                          !eventSlotOpen(
                            eventInstant(day, m, timezone),
                            now.getTime(),
                          )
                        }
                      >
                        {eventTimeLabel(m)}
                      </option>
                    ))
                  : null}
              </SelectField>
            </div>
            <p
              className={cx(
                'text-xs',
                show(problems.when) ? 'text-negative' : 'text-fg-muted',
              )}
            >
              {show(problems.when) ??
                `At least 24 hours ahead, up to 4 months. Times are in ${city}'s time zone.`}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <TextField
              label="How many guests?"
              inputMode="numeric"
              placeholder="e.g. 40"
              value={guests}
              onChange={(e) =>
                setGuests(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))
              }
              error={show(problems.guests)}
            />
            <div className="flex flex-wrap gap-2">
              {GUEST_PRESETS.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={guests === g}
                  onClick={() => setGuests(g)}
                  className={cx(
                    'h-8 rounded-full border px-3 text-[13px] font-medium tabular-nums transition-colors duration-200',
                    guests === g
                      ? 'border-brand bg-brand text-on-brand'
                      : 'border-line bg-surface text-fg hover:border-line-strong',
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <TextArea
            label="What would you like?"
            maxLength={1000}
            placeholder="e.g. Jollof rice, fried rice, peppered chicken, small chops and moi moi"
            value={dishes}
            onChange={(e) => setDishes(e.target.value)}
            error={show(problems.dishes)}
          />

          <div className="flex flex-col gap-1.5">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Budget from (CAD, optional)"
                inputMode="decimal"
                placeholder="400"
                value={budgetMin}
                onChange={(e) =>
                  setBudgetMin(sanitizePriceInput(e.target.value))
                }
              />
              <TextField
                label="Budget up to (CAD, optional)"
                inputMode="decimal"
                placeholder="700"
                value={budgetMax}
                onChange={(e) =>
                  setBudgetMax(sanitizePriceInput(e.target.value))
                }
              />
            </div>
            {show(problems.budget) ? (
              <p className="text-xs text-negative">{problems.budget}</p>
            ) : null}
          </div>
        </Card>

        <Card className="flex flex-col gap-5 p-5">
          <SelectField
            label="City"
            value={city}
            onChange={(e) => {
              setCity(e.target.value)
              setDayKey('')
              setMinutes('')
            }}
            hint={
              toKitchen && kitchen
                ? "Where the event is. You'll add the exact address when you accept a quote."
                : `Cooks who serve ${city} see your request. You'll add the exact address when you accept a quote.`
            }
          >
            {PROVINCES.map((province) => (
              <optgroup key={province} label={province}>
                {AREAS.filter((a) => a.province === province).map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>
          <ChoiceGroup
            label="Delivery or pickup"
            value={fulfillment}
            onChange={setFulfillment}
            options={(
              Object.keys(FULFILLMENT_LABELS) as RequestFulfillment[]
            ).map((f) => ({ value: f, label: FULFILLMENT_LABELS[f] }))}
          />
          <TextArea
            label="Anything else? (optional)"
            maxLength={1000}
            rows={3}
            placeholder="Allergies, dietary needs, serving style, spice level"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Card>

        <FormError message={error} />
        <Button
          className="self-start"
          disabled={busy}
          onClick={() => void onSubmit()}
          icon={
            toKitchen && kitchen ? (
              <StorefrontIcon size={16} />
            ) : (
              <UsersThreeIcon size={16} />
            )
          }
        >
          {busy ? 'Sending...' : sendLabel}
        </Button>
      </div>
    </div>
  )
}
