import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { CheckCircleIcon, WarningIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { TextArea, TextField } from '#/components/ui/Field'
import { requireSession } from '#/lib/session'

export const Route = createFileRoute('/_store/account/delete')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: DeleteAccount,
})

// TODO(data): rpc request_account_deletion({ reason }), then sign out.
// It records a request with a 30-day window; it does not delete immediately.
// When the auth user is finally deleted, a trigger redacts name/phone/address on past orders.
function DeleteAccount() {
  const [confirm, setConfirm] = useState('')
  const [requested, setRequested] = useState(false)

  if (requested) {
    return (
      <div className="mx-auto max-w-xl">
        <Card className="flex flex-col items-start gap-2 p-6">
          <CheckCircleIcon size={28} weight="fill" className="text-positive" />
          <h1 className="font-display text-xl font-semibold tracking-tight text-fg">
            Deletion requested
          </h1>
          <p className="text-sm text-fg-muted">
            Your account will be deleted within 30 days, and you've been signed
            out on this browser. If you change your mind, contact us before
            then.
          </p>
          <Link to="/help" className="mt-2 text-sm font-medium text-brand">
            Contact support
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Delete account" />
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            setRequested(true)
          }}
        >
          <div className="flex items-start gap-2 rounded-tile bg-negative-soft px-4 py-3 text-sm text-fg">
            <WarningIcon size={16} className="mt-0.5 shrink-0 text-negative" />
            <p>
              This sends a request to delete your account. It's deleted within
              30 days, and you'll be signed out now. Kitchens keep a record of
              past orders, but your name, phone and address are removed from
              them.
            </p>
          </div>
          <TextArea
            label="Why are you leaving? (optional)"
            rows={3}
            hint="It helps us improve Potlly."
          />
          <TextField
            label='Type "delete" to confirm'
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <Button
            type="submit"
            variant="danger"
            disabled={confirm.trim().toLowerCase() !== 'delete'}
            className="self-start"
          >
            Request deletion
          </Button>
        </form>
      </Card>
    </div>
  )
}
