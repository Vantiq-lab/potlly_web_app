import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { SelectField, Toggle } from '#/components/ui/Field'
import {
  SaveBar,
  useKitchenSave,
  useMyKitchen,
} from '#/components/cook/KitchenForm'
import { fetchMyKitchenPrivate } from '#/lib/catalog-server'
import { REGION_TIMEZONES, timezoneForArea } from '#/lib/ordering-schedule'
import { updateKitchen } from '#/lib/kitchen-client'
import type { Kitchen } from '#/lib/catalog'

export const Route = createFileRoute('/cook/kitchen/ordering')({
  loader: () => fetchMyKitchenPrivate(),
  component: Ordering,
})

// Same choices as mobile cook/kitchen/ordering.tsx (the DB allows 0-168 h and 1-30 days).
const NOTICE_HOURS = [0, 2, 6, 12, 24, 48, 72]
const DAYS_AHEAD = [3, 7, 14, 30]

const TIMEZONE_LABELS: Record<string, string> = {
  'America/St_Johns': 'Newfoundland',
  'America/Halifax': 'Atlantic',
  'America/Toronto': 'Eastern (Canada)',
  'America/Winnipeg': 'Central (Canada)',
  'America/Regina': 'Saskatchewan',
  'America/Edmonton': 'Mountain (Canada)',
  'America/Vancouver': 'Pacific (Canada)',
  'America/Whitehorse': 'Yukon',
  'America/Yellowknife': 'NWT',
  'America/Iqaluit': 'Nunavut',
  'America/Anchorage': 'Alaska',
  'America/Phoenix': 'Arizona',
  'America/Los_Angeles': 'Pacific (US)',
  'America/Denver': 'Mountain (US)',
  'America/Chicago': 'Central (US)',
  'America/New_York': 'Eastern (US)',
  'America/Indiana/Indianapolis': 'Indiana (Eastern)',
  'America/Detroit': 'Michigan (Eastern)',
  'Pacific/Honolulu': 'Hawaii',
}

function Ordering() {
  const kitchen = useMyKitchen()
  const { pickupAddress } = Route.useLoaderData()
  if (!kitchen) return null
  return (
    <OrderingForm
      key={kitchen.id}
      kitchen={kitchen}
      hasPickupAddress={pickupAddress.trim().length > 0}
    />
  )
}

/**
 * Mirrors mobile cook/kitchen/ordering.tsx. The pickup address and e-Transfer
 * email (kitchen_private) are on the Pickup and payment tab here.
 */
function OrderingForm({
  kitchen,
  hasPickupAddress,
}: {
  kitchen: Kitchen
  hasPickupAddress: boolean
}) {
  const [offersDelivery, setOffersDelivery] = useState(kitchen.offersDelivery)
  const [offersPickup, setOffersPickup] = useState(kitchen.offersPickup)
  const [acceptsAsap, setAcceptsAsap] = useState(kitchen.acceptsAsap)
  const [acceptsPreorders, setAcceptsPreorders] = useState(
    kitchen.acceptsPreorders,
  )
  const [notice, setNotice] = useState(kitchen.preorderMinNoticeHours)
  const [daysAhead, setDaysAhead] = useState(kitchen.preorderMaxDaysAhead)
  const [timezone, setTimezone] = useState(kitchen.timezone)
  const { saving, error, setError, save } = useKitchenSave()

  // Keep the current values selectable even if they aren't presets.
  const noticeOptions = [...new Set([...NOTICE_HOURS, notice])].sort(
    (a, b) => a - b,
  )
  const daysOptions = [...new Set([...DAYS_AHEAD, daysAhead])].sort(
    (a, b) => a - b,
  )
  const zones = [
    ...new Set([...Object.values(REGION_TIMEZONES), kitchen.timezone]),
  ]
  const suggestedZone = timezoneForArea(kitchen.area)
  const pickupMissing = offersPickup && !hasPickupAddress

  function onSave() {
    if (!offersDelivery && !offersPickup) {
      setError('Turn on delivery, pickup, or both.')
      return
    }
    if (!acceptsAsap && !acceptsPreorders) {
      setError('Turn on Order now, pre-orders, or both.')
      return
    }
    if (pickupMissing) {
      setError(
        'Add your pickup address under Pickup and payment before turning on pickup.',
      )
      return
    }
    void save(
      () =>
        updateKitchen(kitchen.id, {
          offersDelivery,
          offersPickup,
          acceptsAsap,
          acceptsPreorders,
          preorderMinNoticeHours: notice,
          preorderMaxDaysAhead: daysAhead,
          timezone,
        }),
      'Ordering settings saved',
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col divide-y divide-line">
        <div className="flex flex-col gap-1 p-5 pb-4">
          <h2 className="text-[15px] font-semibold text-fg">
            Delivery or pickup
          </h2>
          <p className="text-[13px] text-fg-muted">
            Customers choose from what you switch on.
          </p>
        </div>
        <div className="flex flex-col gap-2 p-5">
          <Toggle
            label="Delivery"
            description="You bring orders to the customer."
            checked={offersDelivery}
            onChange={setOffersDelivery}
          />
          {offersDelivery ? (
            <Link
              to="/cook/kitchen/delivery"
              className="self-start text-[13px] font-medium text-brand hover:underline"
            >
              Delivery fee, time and cities
            </Link>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 p-5">
          <Toggle
            label="Pickup"
            description="Customers collect from you."
            checked={offersPickup}
            onChange={setOffersPickup}
          />
          {offersPickup ? (
            <p
              className={
                pickupMissing
                  ? 'text-[13px] text-negative'
                  : 'text-[13px] text-fg-muted'
              }
            >
              {pickupMissing
                ? 'Needs a pickup address first. '
                : 'Your pickup address is shared once you accept an order. '}
              <Link
                to="/cook/kitchen/payment"
                className="font-medium text-brand hover:underline"
              >
                {pickupMissing ? 'Add it' : 'Edit pickup details'}
              </Link>
            </p>
          ) : null}
        </div>
      </Card>

      <Card className="flex flex-col divide-y divide-line">
        <div className="flex flex-col gap-1 p-5 pb-4">
          <h2 className="text-[15px] font-semibold text-fg">
            When customers can order
          </h2>
          <p className="text-[13px] text-fg-muted">
            Times follow your{' '}
            <Link
              to="/cook/kitchen/hours"
              className="font-medium text-brand hover:underline"
            >
              operating hours
            </Link>
            . Pre-order times are the slots inside them.
          </p>
        </div>
        <div className="p-5">
          <Toggle
            label="Order now"
            description="Customers can order for as soon as possible while you're open."
            checked={acceptsAsap}
            onChange={setAcceptsAsap}
          />
        </div>
        <div className="flex flex-col gap-4 p-5">
          <Toggle
            label="Pre-orders"
            description="Customers book a day and time ahead. Good if you only cook on certain days."
            checked={acceptsPreorders}
            onChange={setAcceptsPreorders}
          />
          {acceptsPreorders ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Minimum notice"
                value={notice}
                onChange={(e) => setNotice(Number(e.target.value))}
              >
                {noticeOptions.map((h) => (
                  <option key={h} value={h}>
                    {h === 0 ? 'None' : `${h} hours`}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="How far ahead customers can book"
                value={daysAhead}
                onChange={(e) => setDaysAhead(Number(e.target.value))}
              >
                {daysOptions.map((d) => (
                  <option key={d} value={d}>
                    {d} days
                  </option>
                ))}
              </SelectField>
            </div>
          ) : null}
        </div>
      </Card>

      <Card className="p-5">
        <SelectField
          label="Time zone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          hint={`Suggested for ${kitchen.area || 'your area'}: ${TIMEZONE_LABELS[suggestedZone] ?? suggestedZone}. Your hours and order times use this zone.`}
        >
          {zones.map((z) => (
            <option key={z} value={z}>
              {TIMEZONE_LABELS[z] ?? z}
            </option>
          ))}
        </SelectField>
      </Card>

      <SaveBar saving={saving} error={error} onSave={onSave} />
    </div>
  )
}
