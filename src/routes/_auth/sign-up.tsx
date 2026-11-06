import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { Button } from '#/components/ui/Button'
import { ChoiceGroup, TextField } from '#/components/ui/Field'

export const Route = createFileRoute('/_auth/sign-up')({
  head: () => ({ meta: [{ title: 'Create account | Potlly' }] }),
  component: SignUp,
})

// TODO(auth): supabase.auth.signUp with options.data { full_name, role, referral_code }.
// Signup triggers create the profile, the chef stub kitchen and the referral row.
function SignUp() {
  const [role, setRole] = useState<'customer' | 'chef'>('customer')
  const [code, setCode] = useState('')
  const codeError =
    code && !/^POT-[A-Z0-9]{4}$/i.test(code)
      ? 'Codes look like POT-7K2Q'
      : undefined
  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
        Create your account
      </h1>
      <p className="mt-2 text-fg-muted">
        Order from home kitchens, or open your own.
      </p>
      <form
        className="mt-8 flex flex-col gap-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <ChoiceGroup
          label="I want to"
          value={role}
          onChange={setRole}
          options={[
            { value: 'customer', label: 'Order food' },
            { value: 'chef', label: 'Cook and sell' },
          ]}
        />
        <TextField label="Full name" autoComplete="name" required />
        <TextField label="Email" type="email" autoComplete="email" required />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least 8 characters."
        />
        <TextField
          label="Referral code (optional)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="POT-XXXX"
          error={codeError}
        />
        <Button type="submit" className="h-11">
          {role === 'chef' ? 'Create kitchen account' : 'Create account'}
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
