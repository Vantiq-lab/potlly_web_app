import { createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { TextField } from '#/components/ui/Field'
import { myKitchen } from '#/lib/mock'
import { SignOutButton } from '#/components/SignOutButton'

export const Route = createFileRoute('/cook/settings/')({
  component: () => (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-5">
        <TextField label="Full name" defaultValue={myKitchen.chef} />
        <TextField
          label="Email"
          type="email"
          defaultValue="adaeze.okonkwo@example.ca"
          disabled
          hint="Contact support to change your sign-in email."
        />
        <TextField label="Phone" type="tel" defaultValue="(416) 555-0187" />
        <Button className="self-start">Save</Button>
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
  ),
})
