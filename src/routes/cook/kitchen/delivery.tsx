import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { TextField, Toggle } from '#/components/ui/Field'
import {
  centsFromInput,
  formatFeeRange,
  priceInputFromCents,
  sanitizePriceInput,
} from '#/lib/format'
import { myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/kitchen/delivery')({
  component: Delivery,
})

// TODO(data): kitchens.offers_delivery, delivery_fee, delivery_fee_max (all cents).
function Delivery() {
  const [offers, setOffers] = useState(myKitchen.offersDelivery)
  const [min, setMin] = useState(priceInputFromCents(myKitchen.deliveryFee))
  const [max, setMax] = useState(
    myKitchen.deliveryFeeMax
      ? priceInputFromCents(myKitchen.deliveryFeeMax)
      : '',
  )
  const minC = centsFromInput(min)
  const maxC = max === '' ? undefined : centsFromInput(max)
  const maxError =
    maxC !== undefined && minC !== undefined && maxC <= minC
      ? 'Must be higher than the starting fee'
      : undefined

  return (
    <Card className="flex flex-col gap-5 p-5">
      <Toggle
        label="Offer delivery"
        description="You deliver orders yourself or arrange a driver."
        checked={offers}
        onChange={setOffers}
      />
      {offers ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Delivery fee from (CAD)"
              inputMode="decimal"
              value={min}
              onChange={(e) => setMin(sanitizePriceInput(e.target.value))}
              hint="Use 0 for free delivery."
            />
            <TextField
              label="Up to (optional)"
              inputMode="decimal"
              value={max}
              onChange={(e) => setMax(sanitizePriceInput(e.target.value))}
              error={maxError}
              hint="Set a range if the fee depends on distance."
            />
          </div>
          {minC !== undefined ? (
            <p className="rounded-tile bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
              Customers see{' '}
              <span className="font-semibold text-fg">
                {formatFeeRange(minC, maxC)}
              </span>
              .
              {maxC
                ? ' You confirm the final fee when you accept each order.'
                : null}
            </p>
          ) : null}
        </>
      ) : null}
    </Card>
  )
}
