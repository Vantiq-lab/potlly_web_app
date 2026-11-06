import { useState } from 'react'
import { toast } from 'sonner'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { Button } from '#/components/ui/Button'
import { TextField } from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { signIn } from '#/lib/auth'
import { fetchSession } from '#/lib/session'

/** Only same-app paths, so the redirect param can't send people off-site. */
function safeRedirect(value: unknown): string | undefined {
  return typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//')
    ? value
    : undefined
}

export const Route = createFileRoute('/_auth/sign-in')({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({
    redirect: safeRedirect(s.redirect),
  }),
  head: () => ({ meta: [{ title: 'Sign in | Potlly' }] }),
  component: SignIn,
})

function SignIn() {
  const { redirect } = Route.useSearch()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signIn(email, password)
      const session = await fetchSession()
      await router.invalidate()
      toast.success('Welcome back')
      await router.navigate({
        to: redirect ?? (session?.role === 'chef' ? '/cook' : '/'),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.')
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
        Welcome back
      </h1>
      <p className="mt-2 text-fg-muted">
        Sign in to order or to run your kitchen.
      </p>
      <form className="mt-8 flex flex-col gap-4" onSubmit={onSubmit}>
        <FormError message={error} />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Link
          to="/forgot-password"
          className="-mt-1 self-end text-sm font-medium text-brand"
        >
          Forgot password?
        </Link>
        <Button type="submit" className="h-11" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-sm text-fg-muted">
        New to Potlly?{' '}
        <Link
          to="/sign-up"
          search={redirect ? { redirect } : {}}
          className="font-medium text-brand"
        >
          Create an account
        </Link>
      </p>
    </>
  )
}
