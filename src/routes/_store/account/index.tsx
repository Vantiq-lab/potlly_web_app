import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import {
  BellIcon,
  CaretRightIcon,
  ChatCircleTextIcon,
  ConfettiIcon,
  HeartIcon,
  QuestionIcon,
  ReceiptIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { SelectField, TextField } from '#/components/ui/Field'
import { AREAS, areaLabel } from '#/lib/catalog-constants'
import { areaById, saveAreaCookie } from '#/lib/area'
import { useArea } from '#/lib/useCatalog'
import { useSession } from '#/lib/useSession'
import { requireSession } from '#/lib/session'
import { SignOutButton } from '#/components/SignOutButton'

export const Route = createFileRoute('/_store/account/')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: Account,
})

const LINKS = [
  { to: '/orders', label: 'Your orders', icon: ReceiptIcon },
  { to: '/requests', label: 'Custom requests', icon: ConfettiIcon },
  { to: '/saved', label: 'Saved kitchens and dishes', icon: HeartIcon },
  { to: '/account/reviews', label: 'Your reviews', icon: ChatCircleTextIcon },
  { to: '/account/notifications', label: 'Email and news', icon: BellIcon },
  { to: '/help', label: 'Help', icon: QuestionIcon },
  { to: '/account/delete', label: 'Delete account', icon: TrashIcon },
] as const

// TODO(data, Phase 4): R/W profiles (full_name, phone). The city is a cookie (lib/area.ts).
function Account() {
  const session = useSession()
  const area = useArea()
  const router = useRouter()
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Account"
        description="Your details are shared with a kitchen only when you place an order."
      />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
        <Card className="flex flex-col gap-4 p-5">
          <TextField label="Full name" defaultValue={session?.fullName} />
          <TextField
            label="Email"
            type="email"
            value={session?.email ?? ''}
            disabled
            readOnly
          />
          <TextField label="Phone" type="tel" placeholder="(647) 555-0142" />
          <SelectField
            label="Your city"
            value={area.id}
            onChange={(e) => {
              saveAreaCookie(areaById(e.target.value))
              void router.invalidate()
            }}
            hint="Kitchens near here show first. Saved on this browser."
          >
            {AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {areaLabel(a)}
              </option>
            ))}
          </SelectField>
          <div className="flex gap-2">
            <Button>Save</Button>
            <SignOutButton />
          </div>
        </Card>
        <Card className="h-fit divide-y divide-line">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 px-4 py-3 text-sm text-fg hover:bg-surface-hover"
            >
              <Icon size={17} className="text-fg-muted" />
              <span className="flex-1">{label}</span>
              <CaretRightIcon size={12} className="text-fg-subtle" />
            </Link>
          ))}
        </Card>
      </div>
    </div>
  )
}
