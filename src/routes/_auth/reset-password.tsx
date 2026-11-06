import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { Button, buttonClass } from '#/components/ui/Button'
import { TextField } from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { signOut, updatePassword } from '#/lib/auth'
import { fetchSession } from '#/lib/session'
import { getSupabaseBrowserClient } from '#/lib/supabase/client'

export const Route = createFileRoute('/_auth/reset-password')({
  head: () => ({ meta: [{ title: 'Choose a new password | Potlly' }] }),
  component: ResetPassword,
})

const MIN_PASSWORD = 8

type LinkState =
  { kind: 'checking' } | { kind: 'ready' } | { kind: 'bad'; message: string }

/**
 * Landing page for the reset email. The browser client uses PKCE, so the link
 * arrives as ?code=... and the client exchanges it for a session when it starts.
 * Errors from Supabase can arrive in the query or the hash, so read both.
 */
async function resolveRecoveryLink(): Promise<LinkState> {
  const url = new URL(window.location.href)
  const params = new URLSearchParams(url.hash.slice(1))
  url.searchParams.forEach((value, key) => {
    if (!params.has(key)) params.set(key, value)
  })

  const errorCode = params.get('error_code')
  const errorDescription = params.get('error_description')
  if (errorCode || errorDescription) {
    return {
      kind: 'bad',
      message:
        errorCode === 'otp_expired'
          ? 'That reset link has expired or was already used. Request a new one.'
          : (errorDescription ??
            'That reset link did not work. Request a new one.'),
    }
  }

  const supabase = getSupabaseBrowserClient()
  // Waits for the client's own startup, which exchanges ?code= when present.
  const { data } = await supabase.auth.getSession()
  if (data.session) return { kind: 'ready' }

  const code = params.get('code')
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return { kind: 'ready' }
    return {
      kind: 'bad',
      message: /verifier/i.test(error.message)
        ? 'Open the reset link in the same browser you requested it from, or request a new one.'
        : 'That reset link has expired or was already used. Request a new one.',
    }
  }

  return {
    kind: 'bad',
    message:
      'This page only works from a password reset email. Request a new link.',
  }
}

function ResetPassword() {
  const router = useRouter()
  const [link, setLink] = useState<LinkState>({ kind: 'checking' })
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    void resolveRecoveryLink().then((state) => {
      // Drop the one-time code and any hash so a refresh doesn't replay them.
      window.history.replaceState(null, '', '/reset-password')
      setLink(state)
    })
  }, [])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters.`)
      return
    }
    if (password !== confirm) {
      setError('The passwords do not match.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await updatePassword(password)
      toast.success('Password updated')
      const session = await fetchSession()
      await router.invalidate()
      await router.navigate({
        to: session?.role === 'chef' ? '/cook' : '/',
        replace: true,
      })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update your password.',
      )
      setBusy(false)
    }
  }

  async function onCancel() {
    setBusy(true)
    try {
      await signOut()
    } finally {
      await router.invalidate()
      await router.navigate({ to: '/sign-in', replace: true })
    }
  }

  if (link.kind === 'checking') {
    return <p className="text-fg-muted">Checking your reset link...</p>
  }

  if (link.kind === 'bad') {
    return (
      <>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
          Link not valid
        </h1>
        <div className="mt-6 flex flex-col gap-4">
          <FormError message={link.message} />
          <Link
            to="/forgot-password"
            className={buttonClass('primary', 'md') + ' h-11'}
          >
            Request a new link
          </Link>
        </div>
        <p className="mt-6 text-sm text-fg-muted">
          <Link to="/sign-in" className="font-medium text-brand">
            Back to sign in
          </Link>
        </p>
      </>
    )
  }

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
        Choose a new password
      </h1>
      <p className="mt-2 text-fg-muted">
        You'll stay signed in once it's saved.
      </p>
      <form className="mt-8 flex flex-col gap-4" onSubmit={onSubmit}>
        <FormError message={error} />
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          hint={`At least ${MIN_PASSWORD} characters.`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <TextField
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <Button type="submit" className="h-11" disabled={busy}>
          {busy ? 'Saving...' : 'Save password'}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel and sign out
        </Button>
      </form>
    </>
  )
}
