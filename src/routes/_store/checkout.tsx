import { useMemo, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { parsePhoneNumberFromString } from 'libphonenumber-js'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button, ButtonLink } from '#/components/ui/Button'
import {
  ChoiceGroup,
  SelectField,
  TextArea,
  TextField,
} from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { CartSummary } from '#/components/store/CartSummary'
import { useCartView } from '#/lib/useCartView'
import { getKitchen } from '#/lib/catalog'
import type { Kitchen } from '#/lib/catalog'
import { formatFeeRange, formatPrice } from '#/lib/format'
import { PAYMENT_METHODS } from '#/lib/ordering'
import type { Fulfillment, OrderTiming, PaymentMethod } from '#/lib/ordering'
import { placeOrder } from '#/lib/orders-client'
import { checkPromoCode, describePromo, promoDiscount } from '#/lib/promo-codes'
import type { PromoOffer } from '#/lib/promo-codes'
import {
  canOrderNow,
  formatSlotTime,
  preorderDays,
} from '#/lib/ordering-schedule'
import type { PreorderDay } from '#/lib/ordering-schedule'
import { requireSession } from '#/lib/session'
import { useArea, useCatalog } from '#/lib/useCatalog'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/_store/checkout')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: Checkout,
})

const PHONE_COUNTRY = 'CA'
const DETAILS_KEY = 'potlly.checkoutDetails'

/** Remembered between orders, like mobile's cart-store `details`. */
interface CheckoutDetails {
  fulfillment: Fulfillment
  deliveryAddress: string
  customerName: string
  customerPhone: string
  paymentMethod: PaymentMethod
}

function readDetails(): Partial<CheckoutDetails> {
  try {
    const raw = window.localStorage.getItem(DETAILS_KEY)
    return raw ? (JSON.parse(raw) as Partial<CheckoutDetails>) : {}
  } catch {
    return {}
  }
}

function saveDetails(details: CheckoutDetails) {
  try {
    window.localStorage.setItem(DETAILS_KEY, JSON.stringify(details))
  } catch {
    // Not critical: the form just starts blank next time.
  }
}

function Checkout() {
  const cart = useCartView()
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
  return <CheckoutForm key={kitchen.id} kitchen={kitchen} />
}

// Mirrors HomeCookVenture/src/app/(customer)/checkout.tsx. The server
// (place_order) re-prices from dishes and is the authority on timing; client
// totals are display only.
function CheckoutForm({ kitchen }: { kitchen: Kitchen }) {
  const cart = useCartView()
  const session = useSession()
  const navigate = useNavigate()
  const [saved] = useState(readDetails)

  const [fulfillment, setFulfillment] = useState<Fulfillment>(() =>
    !kitchen.offersDelivery
      ? 'pickup'
      : !kitchen.offersPickup
        ? 'delivery'
        : (saved.fulfillment ?? 'delivery'),
  )
  const [address, setAddress] = useState(saved.deliveryAddress ?? '')
  const [name, setName] = useState(
    saved.customerName || session?.fullName || '',
  )
  const [phone, setPhone] = useState(saved.customerPhone ?? '')
  const [payment, setPayment] = useState<PaymentMethod>(
    kitchen.acceptsEtransfer ? (saved.paymentMethod ?? 'cash') : 'cash',
  )
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [promoInput, setPromoInput] = useState('')
  const [promo, setPromo] = useState<PromoOffer | null>(null)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [checkingPromo, setCheckingPromo] = useState(false)

  // Computed once per visit; a slot that passes meanwhile is caught by the server.
  const [now] = useState(() => new Date())
  const orderNow = canOrderNow(kitchen, now)
  const days = useMemo(() => preorderDays(kitchen, now), [kitchen, now])
  const [timing, setTiming] = useState<OrderTiming>(
    orderNow ? 'asap' : 'scheduled',
  )
  const [dayKey, setDayKey] = useState<string | null>(days[0]?.key ?? null)
  const [slotIso, setSlotIso] = useState<string | null>(null)
  // Empty when no pre-order slots are open.
  const day: PreorderDay | undefined =
    days.find((d) => d.key === dayKey) ?? days.at(0)

  // Prefer the customer's chosen city when this kitchen delivers there (mobile does the same).
  const area = useArea()
  const cities = kitchen.deliveryAreas
  const [city, setCity] = useState<string>(
    () =>
      cities.find((c) => c.toLowerCase() === area.name.toLowerCase()) ??
      cities.at(0) ??
      area.name,
  )

  const soldOut = cart.soldOut
  const parsedPhone = parsePhoneNumberFromString(phone, PHONE_COUNTRY)
  const phoneOk = !!parsedPhone?.isValid()
  // Preview only: place_order checks the code again and is the authority.
  const promoMeetsMin = !promo || cart.subtotal >= promo.minSubtotal
  const discount =
    promo && promoMeetsMin ? promoDiscount(promo, cart.subtotal) : 0

  const problems = {
    soldOut: soldOut.length > 0,
    timing: timing === 'asap' ? !orderNow : !slotIso,
    address: fulfillment === 'delivery' && (!address.trim() || !city.trim()),
    name: !name.trim(),
    phone: !phoneOk,
    promo: !promoMeetsMin,
  }
  const canSend = !Object.values(problems).some(Boolean)

  async function onSend(e: React.FormEvent) {
    e.preventDefault()
    if (!canSend) {
      setShowErrors(true)
      setError(
        problems.soldOut
          ? 'Remove sold-out dishes first.'
          : problems.timing
            ? 'Choose when you want it.'
            : problems.promo && promo
              ? `Spend ${formatPrice(promo.minSubtotal)} on food to use ${promo.code}, or remove the code.`
              : 'Fill in the highlighted details.',
      )
      return
    }
    if (submitting || !parsedPhone) return
    setSubmitting(true)
    setError(null)
    try {
      const placed = await placeOrder({
        kitchenId: kitchen.id,
        items: cart.lines.map((l) => ({
          dishId: l.dishId,
          optionId: l.optionId ?? null,
          quantity: l.quantity,
        })),
        fulfillment,
        timing,
        scheduledFor:
          timing === 'scheduled' && slotIso ? new Date(slotIso) : undefined,
        deliveryAddress: address.trim(),
        deliveryCity: city.trim(),
        customerName: name.trim(),
        customerPhone: parsedPhone.number,
        note: note.trim() || undefined,
        paymentMethod: payment,
        promoCode: promo?.code,
      })
      saveDetails({
        fulfillment,
        deliveryAddress: address.trim(),
        customerName: name.trim(),
        customerPhone: phone.trim(),
        paymentMethod: payment,
      })
      cart.clear()
      toast.success(`Order ${placed.code} sent`, {
        description: "We'll let you know when the kitchen replies.",
      })
      await navigate({
        to: '/orders/$id',
        params: { id: placed.id },
        replace: true,
      })
    } catch (err) {
      // Server messages from place_order are written for customers.
      setError(
        err instanceof Error ? err.message : 'Could not send your order.',
      )
      setSubmitting(false)
    }
  }

  async function onApplyPromo() {
    const code = promoInput.trim()
    if (!code || checkingPromo) return
    setCheckingPromo(true)
    setPromoError(null)
    try {
      const offer = await checkPromoCode(kitchen.id, code)
      setPromo(offer)
      setPromoInput('')
      toast.success(`${offer.code} applied`)
    } catch (err) {
      // check_promo_code's messages are written for customers.
      setPromoError(
        err instanceof Error ? err.message : 'Could not check that code.',
      )
    } finally {
      setCheckingPromo(false)
    }
  }

  const sendButton = (className: string) => (
    <Button
      type="submit"
      form="checkout"
      disabled={submitting}
      className={`h-12 rounded-full text-base ${className}`}
    >
      {submitting ? 'Sending...' : 'Send order request'}
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Checkout"
        description={`Send your order request to ${kitchen.name}. Nothing is charged here; you pay the kitchen directly.`}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <form
          id="checkout"
          className="flex flex-col gap-4"
          onSubmit={onSend}
          noValidate
        >
          <FormError message={error} />
          {soldOut.length ? (
            <FormError
              message={`Sold out now: ${soldOut.map((l) => (l.optionLabel ? `${l.name} · ${l.optionLabel}` : l.name)).join(', ')}. Remove ${soldOut.length === 1 ? 'it' : 'them'} to continue.`}
            />
          ) : null}

          <Card className="flex flex-col gap-5 p-5">
            <ChoiceGroup
              label="How do you want it?"
              value={fulfillment}
              onChange={setFulfillment}
              options={[
                {
                  value: 'delivery',
                  label: 'Delivery',
                  disabled: !kitchen.offersDelivery,
                  description: kitchen.offersDelivery
                    ? `${formatFeeRange(kitchen.deliveryFee, kitchen.deliveryFeeMax)}${kitchen.deliveryEta ? `, ${kitchen.deliveryEta}` : ''}`
                    : "This kitchen doesn't deliver",
                },
                {
                  value: 'pickup',
                  label: 'Pickup',
                  disabled: !kitchen.offersPickup,
                  description: kitchen.offersPickup
                    ? `${kitchen.pickupArea || kitchen.area}. Address shared once accepted`
                    : "This kitchen doesn't offer pickup",
                },
              ]}
            />
            <ChoiceGroup
              label="When?"
              value={timing}
              onChange={setTiming}
              options={[
                {
                  value: 'asap',
                  label: 'As soon as possible',
                  disabled: !orderNow,
                  description: !kitchen.acceptsAsap
                    ? 'This kitchen only takes pre-orders'
                    : orderNow
                      ? 'The kitchen confirms a ready time'
                      : 'Closed right now',
                },
                {
                  value: 'scheduled',
                  label: 'Pre-order',
                  disabled: days.length === 0,
                  description: kitchen.acceptsPreorders
                    ? days.length
                      ? 'Pick a day and time'
                      : 'No pre-order times open right now'
                    : "This kitchen doesn't take pre-orders",
                },
              ]}
            />
            {timing === 'scheduled' && day ? (
              <div className="flex flex-col gap-3">
                <SelectField
                  label="Day"
                  value={day.key}
                  onChange={(e) => {
                    setDayKey(e.target.value)
                    setSlotIso(null)
                  }}
                >
                  {days.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label}
                    </option>
                  ))}
                </SelectField>
                <fieldset>
                  <legend className="mb-1.5 text-[13px] font-medium text-fg">
                    Time (
                    {kitchen.timezone.replace('America/', '').replace('_', ' ')}{' '}
                    time)
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {day.slots.map((slot) => {
                      const iso = slot.toISOString()
                      return (
                        <button
                          key={iso}
                          type="button"
                          aria-pressed={slotIso === iso}
                          onClick={() => setSlotIso(iso)}
                          className={`rounded-full border px-3 py-1.5 text-sm tabular-nums transition-colors ${slotIso === iso ? 'border-brand bg-brand-soft text-fg' : 'border-line text-fg-muted hover:border-line-strong hover:text-fg'}`}
                        >
                          {formatSlotTime(slot, kitchen.timezone)}
                        </button>
                      )
                    })}
                  </div>
                  {showErrors && problems.timing ? (
                    <p className="mt-1.5 text-xs text-negative">
                      Choose a time.
                    </p>
                  ) : null}
                </fieldset>
              </div>
            ) : null}
          </Card>

          <Card className="flex flex-col gap-4 p-5">
            {fulfillment === 'delivery' ? (
              <>
                <TextArea
                  label="Delivery address"
                  rows={2}
                  placeholder="Street, unit, buzzer code"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  error={
                    showErrors && !address.trim()
                      ? 'Add your delivery address'
                      : undefined
                  }
                />
                {cities.length ? (
                  <SelectField
                    label="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    hint="Cities this kitchen delivers to."
                  >
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </SelectField>
                ) : (
                  <TextField
                    label="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    error={
                      showErrors && !city.trim() ? 'Add your city' : undefined
                    }
                  />
                )}
              </>
            ) : null}
            <TextField
              label="Your name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={showErrors && !name.trim() ? 'Add your name' : undefined}
            />
            <TextField
              label="Phone"
              type="tel"
              autoComplete="tel"
              placeholder="(647) 555-0142"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={
                showErrors && !phoneOk
                  ? 'Enter a valid Canadian phone number'
                  : undefined
              }
              hint="The kitchen uses this to reach you about your order."
            />
            <TextArea
              label="Note for the kitchen (optional)"
              rows={2}
              placeholder="Allergies, spice level, drop-off instructions"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Card>

          <Card className="p-5">
            <ChoiceGroup
              label="How will you pay?"
              value={payment}
              onChange={setPayment}
              options={PAYMENT_METHODS.map((m) => ({
                value: m.value,
                label: m.label,
                description:
                  m.value === 'etransfer' && !kitchen.acceptsEtransfer
                    ? "This kitchen doesn't take e-Transfer"
                    : m.hint,
                disabled: m.value === 'etransfer' && !kitchen.acceptsEtransfer,
              }))}
            />
          </Card>

          <Card className="flex flex-col gap-3 p-5">
            <p className="text-[13px] font-medium text-fg">Promo code</p>
            {promo ? (
              <div className="flex items-start justify-between gap-3 rounded-tile border border-line px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-wide text-fg">
                    {promo.code}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {describePromo(promo)}
                  </p>
                  {!promoMeetsMin ? (
                    <p className="mt-1 text-xs font-medium text-negative">
                      Add {formatPrice(promo.minSubtotal - cart.subtotal)} more
                      food to use this code.
                    </p>
                  ) : null}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPromo(null)}
                >
                  Remove
                </Button>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <TextField
                    label="Have a code?"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value)
                      setPromoError(null)
                    }}
                    onKeyDown={(e) => {
                      // Apply instead of submitting the whole order.
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        void onApplyPromo()
                      }
                    }}
                    placeholder="e.g. POTIGA"
                    autoComplete="off"
                    autoCapitalize="characters"
                    maxLength={24}
                    error={promoError ?? undefined}
                  />
                </div>
                <Button
                  variant="secondary"
                  className="mt-[26px]"
                  disabled={!promoInput.trim() || checkingPromo}
                  onClick={() => void onApplyPromo()}
                >
                  {checkingPromo ? 'Checking...' : 'Apply'}
                </Button>
              </div>
            )}
          </Card>

          {sendButton('lg:hidden')}
        </form>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:h-fit">
          <CartSummary
            showCheckout={false}
            discount={discount}
            promoCode={promo?.code}
          />
          {sendButton('hidden lg:inline-flex')}
          <p className="text-xs text-fg-muted">
            The kitchen accepts or declines your request. You'll see updates on
            your order page.
          </p>
        </aside>
      </div>
    </>
  )
}
