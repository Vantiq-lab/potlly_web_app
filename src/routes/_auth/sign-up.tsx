import { useState } from 'react'
import { toast } from 'sonner'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { EnvelopeSimpleIcon } from '@phosphor-icons/react'
import { Button } from '#/components/ui/Button'
import { ChoiceGroup, TextField } from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { signUp } from '#/lib/auth'
import { TERMS_URL } from '#/lib/terms'

export const Route = createFileRoute('/_auth/sign-up')({
  head: () => ({ meta: [{ title: 'Create account | Potlly' }] }),
  component: SignUp,
})

// Signup triggers create the profile, the chef stub kitchen and the referral row.
// No session back from signUp means email confirmation is required: show the check-email step.
function SignUp() {
  const router = useRouter()
  const [role, setRole] = useState<'customer' | 'chef'>('customer')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const codeError =
    code && !/^POT-[A-Z0-9]{4}$/i.test(code)
      ? 'Codes look like POT-7K2Q'
      : undefined

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!agreed || codeError) return
    setBusy(true)
    setError(null)
    try {
      const { needsConfirmation } = await signUp({
        email,
        password,
        fullName,
        role,
        referralCode: code || undefined,
      })
      if (needsConfirmation) {
        setSentTo(email)
        setBusy(false)
        return
      }
      await router.invalidate()
      toast.success('Welcome to Potlly', {
        description:
          role === 'chef'
            ? 'Set up your kitchen to start taking orders.'
            : 'Your account is ready.',
      })
      await router.navigate({ to: role === 'chef' ? '/cook' : '/' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.')
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <div className="flex flex-col items-start">
        <span className="flex size-12 items-center justify-center rounded-tile bg-brand-soft text-brand">
          <EnvelopeSimpleIcon size={24} />
        </span>
        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-fg">
          Check your email
        </h1>
        <p className="mt-2 text-fg-muted">
          We sent a confirmation link to{' '}
          <span className="font-medium text-fg">{sentTo}</span>. Open it to
          finish creating your account, then sign in.
        </p>
        <p className="mt-6 text-sm text-fg-muted">
          Wrong address?{' '}
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="font-medium text-brand"
          >
            Go back
          </button>
        </p>
        <Link to="/sign-in" className="mt-2 text-sm font-medium text-brand">
          Go to sign in
        </Link>
      </div>
    )
  }

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
        Create your account
      </h1>
      <p className="mt-2 text-fg-muted">
        Order from local kitchens, or open your own.
      </p>
      <form className="mt-8 flex flex-col gap-4" onSubmit={onSubmit}>
        <FormError message={error} />
        <ChoiceGroup
          label="I want to"
          value={role}
          onChange={setRole}
          options={[
            { value: 'customer', label: 'Order food' },
            { value: 'chef', label: 'Cook and sell' },
          ]}
        />
        <TextField
          label="Full name"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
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
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="At least 8 characters."
        />
        <TextField
          label="Referral code (optional)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="POT-XXXX"
          error={codeError}
        />
        <label className="flex items-start gap-2.5 text-sm text-fg-muted">
          <input
            type="checkbox"
            required
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
          />
          <span>
            I agree to Potlly's{' '}
            <a
              href={TERMS_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-brand"
            >
              Terms and Conditions
            </a>
          </span>
        </label>
        <Button type="submit" className="h-11" disabled={!agreed || busy}>
          {busy
            ? 'Creating account...'
            : role === 'chef'
              ? 'Create kitchen account'
              : 'Create account'}
        </Button>
      </form>
      <p className="mt-6 text-sm text-fg-muted">
        Already have an account?{' '}
        <Link to="/sign-in" className="font-medium text-brand">
          Sign in
        </Link>
      </p>
    </>
  )
}
