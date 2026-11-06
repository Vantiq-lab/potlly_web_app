import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button, ButtonLink  } from '#/components/ui/Button'
import {
  ChoiceGroup,
  SelectField,
  TextArea,
  TextField,
} from '#/components/ui/Field'
import { CartSummary } from '#/components/store/CartSummary'
import { useCart } from '#/lib/cart'
import { formatFeeRange } from '#/lib/format'
import { getKitchen } from '#/lib/catalog'
import type { Kitchen } from '#/lib/catalog'
import { useCatalog } from '#/lib/useCatalog'
import { requireSession } from '#/lib/session'

export const Route = createFileRoute('/_store/checkout')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: Checkout,
})

function Checkout() {
  const cart = useCart()
  const { kitchens } = useCatalog()
  const kitchen = cart.kitchenId
    ? getKitchen(kitchens, cart.kitchenId)
    : undefined

  if (!kitchen || cart.lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-4">
        <PageHeader title="Checkout" />
        <CartSummary showCheckout={false} />
        {cart.lines.length > 0 ? (
          <p className="text-sm text-fg-muted">
            {cart.kitchenName ?? 'This kitchen'} isn't taking orders on Potlly
            right now. Clear your cart to order from another kitchen.
          </p>
        ) : null}
        <ButtonLink to="/" variant="secondary" className="self-start">
          Browse kitchens
        </ButtonLink>
      </div>
    )
  }
  return <CheckoutForm kitchen={kitchen} />
}

// TODO(data): rpc place_order (Phase 2; server re-prices, never send totals).
// Slots: preorderDays / canOrderNow from lib/ordering-schedule.ts in the kitchen's timezone.
function CheckoutForm({ kitchen }: { kitchen: Kitchen }) {
  const cart = useCart()
  const [method, setMethod] = useState<'delivery' | 'pickup'>(
    kitchen.offersDelivery ? 'delivery' : 'pickup',
  )
  const [when, setWhen] = useState<'now' | 'later'>('now')
  const [payment, setPayment] = useState<'cash' | 'etransfer'>('cash')

  return (
    <>
      <PageHeader
        title="Checkout"
        description={`Send your order request to ${kitchen.name}. Nothing is charged here; you pay the kitchen directly.`}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => e.preventDefault()}
        >
          <Card className="flex flex-col gap-5 p-5">
            <ChoiceGroup
              label="How do you want it?"
              value={method}
              onChange={setMethod}
              options={[
                ...(kitchen.offersDelivery
                  ? [
                      {
                        value: 'delivery' as const,
                        label: 'Delivery',
                        description: formatFeeRange(
                          kitchen.deliveryFee,
                          kitchen.deliveryFeeMax,
                        ),
                      },
                    ]
                  : []),
                ...(kitchen.offersPickup
                  ? [
                      {
                        value: 'pickup' as const,
                        label: 'Pickup',
                        description: 'Address shared once accepted',
                      },
                    ]
                  : []),
              ]}
            />
            <ChoiceGroup
              label="When?"
              value={when}
              onChange={setWhen}
              options={[
                {
                  value: 'now',
                  label: 'As soon as possible',
                  description: 'The kitchen confirms a ready time',
                },
                ...(kitchen.acceptsPreorders
                  ? [
                      {
                        value: 'later' as const,
                        label: 'Schedule for later',
                        description: 'Pick a slot',
                      },
                    ]
                  : []),
              ]}
            />
            {when === 'later' ? (
              <SelectField label="Time slot">
                <option>Saturday, Nov 7, 12:00 to 12:30</option>
                <option>Saturday, Nov 7, 12:30 to 13:00</option>
                <option>Sunday, Nov 8, 13:00 to 13:30</option>
              </SelectField>
            ) : null}
          </Card>

          <Card className="flex flex-col gap-4 p-5">
            {method === 'delivery' ? (
              <TextArea
                label="Delivery address"
                rows={2}
                placeholder="Street, unit, buzzer code"
              />
            ) : null}
            <TextField
              label="Phone"
              type="tel"
              placeholder="(647) 555-0142"
              hint="The kitchen uses this to reach you about your order."
            />
            <TextArea
              label="Note for the kitchen (optional)"
              rows={2}
              placeholder="Allergies, spice level, drop-off instructions"
            />
          </Card>

          <Card className="p-5">
            <ChoiceGroup
              label="How will you pay?"
              value={payment}
              onChange={setPayment}
              options={[
                {
                  value: 'cash',
                  label: 'Cash',
                  description:
                    method === 'delivery' ? 'Pay on delivery' : 'Pay at pickup',
                },
                ...(kitchen.acceptsEtransfer
                  ? [
                      {
                        value: 'etransfer' as const,
                        label: 'Interac e-Transfer',
                        description: 'Email shared once accepted',
                      },
                    ]
                  : []),
              ]}
            />
          </Card>

          <Button
            type="submit"
            disabled={!cart.lines.length}
            className="h-12 rounded-full text-base lg:hidden"
          >
            Send order request
          </Button>
        </form>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:h-fit">
          <CartSummary showCheckout={false} />
          <Button
            disabled={!cart.lines.length}
            className="hidden h-12 rounded-full text-base lg:inline-flex"
          >
            Send order request
          </Button>
          <p className="text-xs text-fg-muted">
            The kitchen accepts or declines your request. You'll see updates on
            your order page.
          </p>
        </aside>
      </div>
    </>
  )
}
