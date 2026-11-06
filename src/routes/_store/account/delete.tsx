import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { WarningIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { TextField } from '#/components/ui/Field'

export const Route = createFileRoute('/_store/account/delete')({
  component: DeleteAccount,
})

// TODO(data): rpc request_account_deletion. Past orders keep totals but your name, phone and address are removed.
function DeleteAccount() {
  const [confirm, setConfirm] = useState('')
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Delete account" />
      <Card className="flex flex-col gap-4 p-5">
        <p className="flex items-start gap-2 rounded-tile bg-negative-soft px-4 py-3 text-sm text-fg">
          <WarningIcon size={16} className="mt-0.5 shrink-0 text-negative" />
          This permanently deletes your account. Kitchens keep a record of past
          orders, but your name, phone and address are removed from them.
        </p>
        <TextField
          label='Type "delete" to confirm'
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <Button
          variant="danger"
          disabled={confirm.trim().toLowerCase() !== 'delete'}
          className="self-start"
        >
          Delete my account
        </Button>
      </Card>
    </div>
  )
}
