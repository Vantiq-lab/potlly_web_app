import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { LockSimpleIcon } from '@phosphor-icons/react'
import { Card } from '#/components/ui/Card'
import { TextArea, TextField } from '#/components/ui/Field'
import {
  SaveBar,
  useKitchenSave,
  useMyKitchen,
} from '#/components/cook/KitchenForm'
import { fetchMyKitchenPrivate } from '#/lib/catalog-server'
import { updateKitchen, updateKitchenPrivate } from '#/lib/kitchen-client'
import type { KitchenPrivate } from '#/lib/kitchen-client'
import type { Kitchen } from '#/lib/catalog'

export const Route = createFileRoute('/cook/kitchen/payment')({
  loader: () => fetchMyKitchenPrivate(),
  component: Payment,
})

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Payment() {
  const kitchen = useMyKitchen()
  const initial = Route.useLoaderData()
  if (!kitchen) return null
  return <PaymentForm key={kitchen.id} kitchen={kitchen} initial={initial} />
}

/**
 * The pickup and e-Transfer half of mobile cook/kitchen/ordering.tsx. The
 * address and email are kitchen_private (owner-only), copied onto an order when
 * it's accepted; the pickup area is public on kitchens.pickup_area. A trigger
 * keeps kitchens.accepts_etransfer in step with the email.
 */
function PaymentForm({
  kitchen,
  initial,
}: {
  kitchen: Kitchen
  initial: KitchenPrivate
}) {
  const [pickupArea, setPickupArea] = useState(kitchen.pickupArea)
  const [pickupAddress, setPickupAddress] = useState(initial.pickupAddress)
  const [etransferEmail, setEtransferEmail] = useState(initial.etransferEmail)
  const { saving, error, setError, save } = useKitchenSave()

  const pickupMissing = kitchen.offersPickup && !pickupAddress.trim()
  const emailInvalid =
    !!etransferEmail.trim() && !EMAIL_RE.test(etransferEmail.trim())

  function onSave() {
    if (pickupMissing) {
      setError(
        'Pickup is on, so customers need an address. Add one, or turn pickup off under Ordering.',
      )
      return
    }
    if (emailInvalid) {
      setError("That e-Transfer email doesn't look right.")
      return
    }
    void save(async () => {
      await updateKitchenPrivate(kitchen.id, { pickupAddress, etransferEmail })
      await updateKitchen(kitchen.id, { pickupArea })
    }, 'Pickup and payment saved')
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <p className="flex items-start gap-2 rounded-tile bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
        <LockSimpleIcon size={16} className="mt-0.5 shrink-0" />
        Only you can see the address and email. They're added to an order when
        you accept it.
      </p>
      <TextField
        label="Pickup area (public)"
        placeholder="Near Finch and Weston"
        maxLength={120}
        value={pickupArea}
        onChange={(e) => setPickupArea(e.target.value)}
        hint="Shown on your kitchen page so customers know roughly where pickup is."
      />
      <TextArea
        label="Pickup address (private)"
        rows={3}
        maxLength={200}
        placeholder="Street, unit, buzzer code"
        value={pickupAddress}
        onChange={(e) => setPickupAddress(e.target.value)}
        error={pickupMissing ? 'Needed while pickup is on' : undefined}
      />
      <TextField
        label="Interac e-Transfer email"
        type="email"
        autoComplete="email"
        maxLength={254}
        placeholder="you@example.com"
        value={etransferEmail}
        onChange={(e) => setEtransferEmail(e.target.value)}
        error={emailInvalid ? 'Check this email' : undefined}
        hint="Customers paying by e-Transfer send money here. Leave it empty to take cash only."
      />
      <SaveBar saving={saving} error={error} onSave={onSave} />
    </Card>
  )
}
