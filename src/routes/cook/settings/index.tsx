import { Link, createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { TextField } from '#/components/ui/Field'
import { SignOutButton } from '#/components/SignOutButton'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/cook/settings/')({
  component: AccountSettings,
})

// Mirrors mobile cook/settings/account.tsx: name and email are shown, not edited.
// The phone customers see is the kitchen's, on Kitchen profile.
function AccountSettings() {
  const session = useSession()
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-5">
        <TextField
          label="Full name"
          value={session?.fullName ?? ''}
          disabled
          readOnly
        />
        <TextField
          label="Email"
          type="email"
          value={session?.email ?? ''}
          disabled
          readOnly
          hint="Contact support to change your name or sign-in email."
        />
        <p className="text-[13px] text-fg-muted">
          Your kitchen's name, phone and address are on{' '}
          <Link to="/cook/kitchen" className="font-medium text-brand">
            Kitchen profile
          </Link>
          .
        </p>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-sm font-semibold text-fg">Sign out</h2>
          <p className="text-[13px] text-fg-muted">
            Sign out of Potlly on this browser.
          </p>
        </div>
        <SignOutButton />
      </Card>
    </div>
  )
}
