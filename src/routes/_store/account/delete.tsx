import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { CheckCircleIcon, WarningIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { TextArea, TextField } from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { requestAccountDeletion } from '#/lib/profile-client'
import { requireSession } from '#/lib/session'

export const Route = createFileRoute('/_store/account/delete')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: DeleteAccount,
})

/**
 * `request_account_deletion` records a request with a 30-day window rather
 * than deleting now, then we sign out (mobile's requestAccountDeletion). When
 * the account is finally deleted, a trigger redacts name, phone and address on
 * past orders.
 */
function DeleteAccount() {
  const [confirm, setConfirm] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [requested, setRequested] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await requestAccountDeletion(reason)
      // Signed out now. Don't invalidate here: this page requires a session, so
      // it would redirect to sign-in before the confirmation shows. The next
      // navigation re-reads the session.
      setRequested(true)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send your request.',
      )
    } finally {
      setBusy(false)
    }
  }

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
          onSubmit={(e) => void onSubmit(e)}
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
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            hint="It helps us improve Potlly."
          />
          <TextField
            label='Type "delete" to confirm'
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <FormError message={error} />
          <Button
            type="submit"
            variant="danger"
            disabled={busy || confirm.trim().toLowerCase() !== 'delete'}
            className="self-start"
          >
            {busy ? 'Sending request...' : 'Request deletion'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
