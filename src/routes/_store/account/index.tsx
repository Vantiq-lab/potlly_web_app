import { useEffect, useState } from 'react'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { parsePhoneNumberFromString } from 'libphonenumber-js'
import { toast } from 'sonner'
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
import { FormError } from '#/components/ui/FormError'
import { AREAS, areaLabel } from '#/lib/catalog-constants'
import { areaById, saveAreaCookie } from '#/lib/area'
import { useArea } from '#/lib/useCatalog'
import { useSession } from '#/lib/useSession'
import { requireSession } from '#/lib/session'
import { SignOutButton } from '#/components/SignOutButton'
import {
  readCheckoutDetails,
  saveCheckoutDetails,
} from '#/lib/checkout-details'
import { updateMyName } from '#/lib/profile-client'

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

/**
 * The name is `profiles.full_name`. There's no profile column for a phone, so
 * the phone is checkout's saved copy on this browser (lib/checkout-details.ts),
 * and the city is the `potlly_area` cookie (lib/area.ts).
 */
function Account() {
  const session = useSession()
  const area = useArea()
  const router = useRouter()
  const [name, setName] = useState(session?.fullName ?? '')
  const [phone, setPhone] = useState('')
  const [savedPhone, setSavedPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // localStorage only exists in the browser, so read it after hydration.
  useEffect(() => {
    const stored = readCheckoutDetails().customerPhone ?? ''
    setPhone(stored)
    setSavedPhone(stored)
  }, [])

  const nameChanged = name.trim() !== (session?.fullName ?? '')
  const phoneChanged = phone.trim() !== savedPhone
  const parsedPhone = phone.trim()
    ? parsePhoneNumberFromString(phone, 'CA')
    : undefined
  const phoneOk = !phone.trim() || !!parsedPhone?.isValid()

  async function onSave(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!name.trim()) {
      setError('Enter your name.')
      return
    }
    if (!phoneOk) {
      setError('Enter a valid Canadian phone number, or leave it blank.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (nameChanged) await updateMyName(session.userId, name)
      if (phoneChanged) {
        const formatted = parsedPhone?.formatNational() ?? ''
        saveCheckoutDetails({ customerPhone: formatted })
        setPhone(formatted)
        setSavedPhone(formatted)
      }
      toast.success('Saved')
      await router.invalidate()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Account"
        description="Your details are shared with a kitchen only when you place an order."
      />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
        <Card className="p-5">
          <form className="flex flex-col gap-4" onSubmit={onSave}>
            <TextField
              label="Full name"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              hint="Kitchens see the name you enter at checkout on each order."
            />
            <TextField
              label="Email"
              type="email"
              value={session?.email ?? ''}
              disabled
              readOnly
              hint="Contact support to change your sign-in email."
            />
            <TextField
              label="Phone"
              type="tel"
              autoComplete="tel"
              placeholder="(647) 555-0142"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              hint="Fills in checkout for you. Saved on this browser."
            />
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
            <FormError message={error} />
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={saving || (!nameChanged && !phoneChanged)}
              >
                {saving ? 'Saving...' : 'Save'}
              </Button>
              <SignOutButton />
            </div>
          </form>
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
