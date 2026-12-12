import { useState } from 'react'
import {
  Link,
  createFileRoute,
  getRouteApi,
  useRouter,
} from '@tanstack/react-router'
import {
  CopyIcon,
  PlusIcon,
  SealCheckIcon,
  TicketIcon,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { ButtonLink, Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import type { Tone } from '#/components/ui/Badge'
import { Toggle } from '#/components/ui/Field'
import { formatPrice } from '#/lib/format'
import { describePromo, promoState } from '#/lib/promo-codes'
import type { PromoCode, PromoState } from '#/lib/promo-codes'
import { fetchMyPromoCodes } from '#/lib/promo-codes-server'
import { setPromoCodeActive } from '#/lib/promo-codes-client'

export const Route = createFileRoute('/cook/promo-codes/')({
  loader: () => fetchMyPromoCodes(),
  head: () => ({ meta: [{ title: 'Promo codes | Potlly' }] }),
  component: PromoCodesPage,
})

const cookRoute = getRouteApi('/cook')

/** Mirrors mobile cook/kitchen/promo-codes/index.tsx. */
function PromoCodesPage() {
  const codes = Route.useLoaderData()
  const { kitchen } = cookRoute.useLoaderData()

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Promo codes"
        description="Customers type a code at checkout. The discount comes off the food, not delivery, and you collect the lower total, so the saving comes out of what you're paid."
        actions={
          <ButtonLink
            to="/cook/promo-codes/$codeId"
            params={{ codeId: 'new' }}
            icon={<PlusIcon size={16} weight="bold" />}
          >
            New code
          </ButtonLink>
        }
      />
      {codes.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 px-5 py-12 text-center">
          <TicketIcon size={28} weight="light" className="text-fg-subtle" />
          <p className="font-medium text-fg">No promo codes yet</p>
          <p className="max-w-sm text-sm text-fg-muted">
            Give customers a code for money off at checkout. Great for launches,
            regulars and flyers.
          </p>
          <ButtonLink
            to="/cook/promo-codes/$codeId"
            params={{ codeId: 'new' }}
            className="mt-2"
          >
            Create a code
          </ButtonLink>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {codes.map((code) => (
            <PromoCard
              key={code.id}
              code={code}
              kitchenName={kitchen?.name ?? 'my kitchen'}
            />
          ))}
        </div>
      )}
    </div>
  )
}

const STATE: Record<PromoState, { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'positive' },
  paused: { label: 'Paused', tone: 'neutral' },
  scheduled: { label: 'Starts later', tone: 'info' },
  expired: { label: 'Expired', tone: 'neutral' },
  'used up': { label: 'Used up', tone: 'warning' },
}

function PromoCard({
  code,
  kitchenName,
}: {
  code: PromoCode
  kitchenName: string
}) {
  const router = useRouter()
  const [active, setActive] = useState(code.isActive)
  const state = STATE[promoState({ ...code, isActive: active })]
  const editable = code.createdBy === 'kitchen'

  const limits = [
    code.perCustomerLimit === 1
      ? 'Once per customer'
      : `${code.perCustomerLimit}x per customer`,
    code.maxUses !== null
      ? `${code.uses}/${code.maxUses} used`
      : `${code.uses} used`,
    code.endsAt ? `Ends ${formatDate(code.endsAt)}` : null,
  ].filter(Boolean)

  async function onToggle(next: boolean) {
    setActive(next)
    try {
      await setPromoCodeActive(code.id, next)
      await router.invalidate()
    } catch (err) {
      setActive(!next)
      toast.error(err instanceof Error ? err.message : 'Could not update it')
    }
  }

  async function onShare() {
    const message = `Use code ${code.code} for ${describePromo(code)} at ${kitchenName} on Potlly.`
    try {
      await navigator.clipboard.writeText(message)
      toast.success('Copied', { description: message })
    } catch {
      toast.error('Could not copy. Select the code and copy it yourself.')
    }
  }

  return (
    <Card className="flex flex-col gap-2 p-5">
      <div className="flex items-center gap-2">
        {editable ? (
          <Link
            to="/cook/promo-codes/$codeId"
            params={{ codeId: code.id }}
            className="font-display text-lg font-semibold tracking-wide text-fg hover:text-brand"
          >
            {code.code}
          </Link>
        ) : (
          <span className="font-display text-lg font-semibold tracking-wide text-fg">
            {code.code}
          </span>
        )}
        <Badge tone={state.tone}>{state.label}</Badge>
      </div>
      <p className="text-sm font-medium text-fg">{describePromo(code)}</p>
      <p className="text-[13px] text-fg-muted">{limits.join(' · ')}</p>
      {code.completedUses > 0 ? (
        <p className="text-[13px] text-fg-muted">
          {code.completedUses} completed order
          {code.completedUses === 1 ? '' : 's'},{' '}
          {formatPrice(code.discountGiven)} given in discounts
        </p>
      ) : null}
      {code.label ? (
        <p className="text-[13px] text-fg-muted">{code.label}</p>
      ) : null}
      <div className="mt-2 flex flex-col gap-3 border-t border-line pt-3">
        {editable ? (
          <Toggle label="Active" checked={active} onChange={onToggle} />
        ) : (
          <p className="inline-flex items-center gap-1.5 text-[13px] text-fg-muted">
            <SealCheckIcon size={14} />
            Potlly partnership. Contact Potlly to change it.
          </p>
        )}
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<CopyIcon size={14} />}
            onClick={() => void onShare()}
          >
            Copy share message
          </Button>
          {editable ? (
            <ButtonLink
              to="/cook/promo-codes/$codeId"
              params={{ codeId: code.id }}
              variant="ghost"
              size="sm"
            >
              Edit
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </Card>
  )
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}
