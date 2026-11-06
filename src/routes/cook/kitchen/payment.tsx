import { createFileRoute } from '@tanstack/react-router'
import { LockSimpleIcon } from '@phosphor-icons/react'
import { Card } from '#/components/ui/Card'
import { TextArea, TextField } from '#/components/ui/Field'

export const Route = createFileRoute('/cook/kitchen/payment')({
  component: () => (
    <Card className="flex flex-col gap-4 p-5">
      <p className="flex items-start gap-2 rounded-tile bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
        <LockSimpleIcon size={16} className="mt-0.5 shrink-0" />
        Only you can see these. They're added to an order when you accept it.
        Pickup and e-Transfer stay off until they're filled in.
      </p>
      <TextArea
        label="Pickup address"
        rows={3}
        placeholder="Street, unit, buzzer code"
      />
      <TextField
        label="Interac e-Transfer email"
        type="email"
        placeholder="you@example.com"
        hint="Customers paying by e-Transfer send money here."
      />
    </Card>
  ),
})
