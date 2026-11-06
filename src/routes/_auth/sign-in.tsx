import { Link, createFileRoute } from '@tanstack/react-router'
import { Button } from '#/components/ui/Button'
import { TextField } from '#/components/ui/Field'

export const Route = createFileRoute('/_auth/sign-in')({
  head: () => ({ meta: [{ title: 'Sign in | Potlly' }] }),
  component: SignIn,
})

// TODO(auth): supabase.auth.signInWithPassword, then route chefs to /cook based on profiles.role.
function SignIn() {
  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
        Welcome back
      </h1>
      <p className="mt-2 text-fg-muted">
        Sign in to order or to run your kitchen.
      </p>
      <form
        className="mt-8 flex flex-col gap-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <TextField label="Email" type="email" autoComplete="email" required />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
        />
        <Button type="submit" className="h-11">
          Sign in
        </Button>
      </form>
      <p className="mt-6 text-sm text-fg-muted">
        New to Potlly?{' '}
        <Link to="/sign-up" className="font-medium text-brand">
          Create an account
        </Link>
      </p>
    </>
  )
}
