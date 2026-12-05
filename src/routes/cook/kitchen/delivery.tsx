import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { CheckIcon } from '@phosphor-icons/react'
import { Card } from '#/components/ui/Card'
import { TextField } from '#/components/ui/Field'
import {
  SaveBar,
  useKitchenSave,
  useMyKitchen,
} from '#/components/cook/KitchenForm'
import { AREAS, PROVINCES } from '#/lib/catalog-constants'
import {
  centsFromInput,
  formatFeeRange,
  priceInputFromCents,
  sanitizePriceInput,
} from '#/lib/format'
import { updateKitchen } from '#/lib/kitchen-client'
import type { Kitchen } from '#/lib/catalog'
import { cx } from '#/lib/cx'

export const Route = createFileRoute('/cook/kitchen/delivery')({
  component: Delivery,
})

/** Same presets as mobile cook/kitchen/delivery.tsx. */
const ETA_PRESETS = ['20–30 min', '30–45 min', '45–60 min', '60–90 min']

function Delivery() {
  const kitchen = useMyKitchen()
  if (!kitchen) return null
  return <DeliveryForm key={kitchen.id} kitchen={kitchen} />
}

/**
 * Mirrors mobile cook/kitchen/delivery.tsx: fee (cents, optional range), ETA
 * and delivery cities. Turning delivery on or off lives on the Ordering tab.
 */
function DeliveryForm({ kitchen }: { kitchen: Kitchen }) {
  const [fee, setFee] = useState(priceInputFromCents(kitchen.deliveryFee))
  const [feeMax, setFeeMax] = useState(
    kitchen.deliveryFeeMax ? priceInputFromCents(kitchen.deliveryFeeMax) : '',
  )
  const [eta, setEta] = useState(kitchen.deliveryEta)
  const [areas, setAreas] = useState<string[]>(kitchen.deliveryAreas)
  const { saving, error, save } = useKitchenSave()

  const etaOptions = [
    ...new Set([
      ...ETA_PRESETS,
      ...(kitchen.deliveryEta ? [kitchen.deliveryEta] : []),
    ]),
  ]
  const feeCents = centsFromInput(fee)
  const feeMaxCents = feeMax.trim() ? centsFromInput(feeMax) : null
  const rangeOk =
    feeMaxCents === null ||
    (feeMaxCents !== undefined &&
      feeCents !== undefined &&
      feeMaxCents > feeCents)
  const canSave = feeCents !== undefined && rangeOk

  function toggleArea(name: string) {
    setAreas((current) =>
      current.includes(name)
        ? current.filter((a) => a !== name)
        : [...current, name],
    )
  }

  function onSave() {
    if (!canSave) return
    void save(
      () =>
        updateKitchen(kitchen.id, {
          deliveryFee: feeCents,
          deliveryFeeMax: feeMaxCents ?? null,
          deliveryEta: eta,
          deliveryAreas: areas,
        }),
      'Delivery details saved',
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {!kitchen.offersDelivery ? (
        <p className="rounded-tile bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
          Delivery is off, so customers can't choose it. Turn it on under{' '}
          <Link to="/cook/kitchen/ordering" className="font-medium text-brand">
            Ordering
          </Link>
          .
        </p>
      ) : null}

      <Card className="flex flex-col gap-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={
              feeMax.trim() ? 'Lowest delivery fee (CAD)' : 'Delivery fee (CAD)'
            }
            inputMode="decimal"
            placeholder="5.00"
            value={fee}
            onChange={(e) => setFee(sanitizePriceInput(e.target.value))}
            error={
              feeCents === undefined
                ? 'Enter a fee, or 0 for free delivery'
                : undefined
            }
            hint="Use 0 for free delivery."
          />
          <TextField
            label="Highest delivery fee (optional)"
            inputMode="decimal"
            placeholder="9.00"
            value={feeMax}
            onChange={(e) => setFeeMax(sanitizePriceInput(e.target.value))}
            error={rangeOk ? undefined : 'Must be more than the lowest fee'}
            hint="Set a range if the fee depends on distance."
          />
        </div>
        {feeCents !== undefined && rangeOk ? (
          <p className="rounded-tile bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
            Customers see{' '}
            <span className="font-semibold text-fg">
              {formatFeeRange(feeCents, feeMaxCents)}
            </span>
            .
            {feeMaxCents
              ? ' You pick the final fee inside the range when you accept each order.'
              : null}
          </p>
        ) : null}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-medium text-fg">
            Estimated delivery time
          </legend>
          <div className="flex flex-wrap gap-2">
            {etaOptions.map((option) => {
              const selected = option === eta
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setEta(selected ? '' : option)}
                  className={cx(
                    'h-8 rounded-full border px-3 text-[13px] font-medium transition-colors duration-200',
                    selected
                      ? 'border-brand bg-brand text-on-brand'
                      : 'border-line bg-surface text-fg hover:border-line-strong',
                  )}
                >
                  {option}
                </button>
              )
            })}
          </div>
        </fieldset>
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[13px] font-medium text-fg">
            Cities you deliver to
          </h2>
          <span className="text-[13px] text-fg-muted">
            {areas.length} selected
          </span>
        </div>
        {PROVINCES.map((province) => (
          <fieldset key={province} className="flex flex-col gap-2">
            <legend className="mb-1 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
              {province}
            </legend>
            <div className="flex flex-wrap gap-2">
              {AREAS.filter((a) => a.province === province).map((area) => {
                const selected = areas.includes(area.name)
                return (
                  <button
                    key={area.id}
                    type="button"
                    role="checkbox"
                    aria-checked={selected}
                    onClick={() => toggleArea(area.name)}
                    className={cx(
                      'flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors duration-200',
                      selected
                        ? 'border-brand bg-brand-soft text-fg'
                        : 'border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg',
                    )}
                  >
                    {selected ? (
                      <CheckIcon
                        size={13}
                        weight="bold"
                        className="text-brand"
                      />
                    ) : null}
                    {area.name}
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}
      </Card>

      <SaveBar
        saving={saving}
        error={error}
        disabled={!canSave}
        onSave={onSave}
      />
    </div>
  )
}
