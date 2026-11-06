import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { TextField, Toggle } from '#/components/ui/Field'
import { myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/kitchen/ordering')({
  component: Ordering,
})

// TODO(data): kitchens.offers_*, accepts_*, preorder_* flags.
function Ordering() {
  const [pickup, setPickup] = useState(myKitchen.offersPickup)
  const [now, setNow] = useState(true)
  const [pre, setPre] = useState(myKitchen.acceptsPreorder)
  return (
    <Card className="flex flex-col divide-y divide-line">
      <div className="p-5">
        <Toggle
          label="Offer pickup"
          description="Needs a pickup address under Pickup and payment."
          checked={pickup}
          onChange={setPickup}
        />
      </div>
      <div className="p-5">
        <Toggle
          label="Order now"
          description="Customers can order for as soon as possible while you're open."
          checked={now}
          onChange={setNow}
        />
      </div>
      <div className="flex flex-col gap-4 p-5">
        <Toggle
          label="Pre-orders"
          description="Customers can book a slot for a later time."
          checked={pre}
          onChange={setPre}
        />
        {pre ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Minimum notice (hours)"
              type="number"
              min={1}
              defaultValue={4}
            />
            <TextField
              label="Book up to (days ahead)"
              type="number"
              min={1}
              defaultValue={7}
            />
          </div>
        ) : null}
      </div>
    </Card>
  )
}
