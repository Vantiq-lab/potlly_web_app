import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { Button } from '#/components/ui/Button'
import { TextField } from '#/components/ui/Field'
import { requestPasswordReset } from '#/lib/auth'

export const Route = createFileRoute('/_auth/forgot-password')({
  head: () => ({ meta: [{ title: 'Reset your password | Potlly' }] }),
  component: ForgotPassword,
})

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await requestPasswordReset(email)
    } catch {
      // Same message either way, so the form never reveals whether an account exists.
    }
    setSentTo(email.trim())
    setBusy(false)
  }

  if (sentTo) {
    return (
      <>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
          Check your email
        </h1>
        <p className="mt-2 text-fg-muted">
          If an account exists for{' '}
          <span className="font-medium text-fg">{sentTo}</span>, we sent a link
          to reset your password. Open it in this browser.
        </p>
        <p className="mt-6 text-sm text-fg-muted">
          Wrong address?{' '}
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="font-medium text-brand"
          >
            Try again
          </button>
        </p>
      </>
    )
  }

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
        Reset your password
      </h1>
      <p className="mt-2 text-fg-muted">
        Enter the email you signed up with and we'll send you a reset link.
      </p>
      <form className="mt-8 flex flex-col gap-4" onSubmit={onSubmit}>
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" className="h-11" disabled={busy}>
          {busy ? 'Sending...' : 'Send reset link'}
        </Button>
      </form>
      <p className="mt-6 text-sm text-fg-muted">
        Remembered it?{' '}
        <Link to="/sign-in" className="font-medium text-brand">
          Sign in
        </Link>
      </p>
    </>
  )
}
