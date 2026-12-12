import { useState } from 'react'
import {
  Link,
  createFileRoute,
  getRouteApi,
  notFound,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { ArrowLeftIcon, TrashIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { FormError } from '#/components/ui/FormError'
import { Modal } from '#/components/ui/Modal'
import { ChoiceGroup, TextField, Toggle } from '#/components/ui/Field'
import { cx } from '#/lib/cx'
import { centsFromInput, formatPrice, sanitizePriceInput } from '#/lib/format'
import {
  EMPTY_PROMO_DRAFT,
  PROMO_LABEL_MAX,
  describePromo,
  draftPromoError,
  draftValue,
  normalizePromoCode,
  promoDiscount,
  promoToDraft,
} from '#/lib/promo-codes'
import type {
  PromoCode,
  PromoDraft,
  PromoEnd,
  PromoKind,
} from '#/lib/promo-codes'
import { fetchMyPromoCodes } from '#/lib/promo-codes-server'
import {
  createPromoCode,
  deletePromoCode,
  updatePromoCode,
} from '#/lib/promo-codes-client'

export const Route = createFileRoute('/cook/promo-codes/$codeId')({
  loader: async ({ params }) => {
    if (params.codeId === 'new') return null
    // Only the chef's own kitchen-made codes are editable here.
    const code = (await fetchMyPromoCodes()).find(
      (c) => c.id === params.codeId && c.createdBy === 'kitchen',
    )
    if (!code) throw notFound()
    return code
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData ? loaderData.code : 'New promo code'} | Potlly` },
    ],
  }),
  notFoundComponent: () => (
    <Card className="mx-auto max-w-4xl p-6">
      <p className="text-sm font-medium text-fg">Promo code not found</p>
      <p className="mt-1 text-sm text-fg-muted">
        It may have been deleted, or it's a Potlly partnership code. Contact
        Potlly to change those.{' '}
        <Link to="/cook/promo-codes" className="font-medium text-brand">
          Back to your codes
        </Link>
      </p>
    </Card>
  ),
  component: PromoCodePage,
})

const cookRoute = getRouteApi('/cook')

const PER_CUSTOMER = [1, 2, 3, 5, 10]
const END_OPTIONS: Array<{ value: Exclude<PromoEnd, 'keep'>; label: string }> =
  [
    { value: 'none', label: 'No end date' },
    { value: '7days', label: '7 days' },
    { value: '30days', label: '30 days' },
    { value: '90days', label: '90 days' },
  ]

function PromoCodePage() {
  const code = Route.useLoaderData()
  const { kitchen } = cookRoute.useLoaderData()
  if (!kitchen) {
    return (
      <Card className="mx-auto max-w-4xl p-6 text-sm text-fg-muted">
        We couldn't find your kitchen. Refresh the page, or contact us from Help
        if it keeps happening.
      </Card>
    )
  }
  return (
    <PromoForm
      key={code?.id ?? 'new'}
      existing={code ?? undefined}
      kitchenId={kitchen.id}
    />
  )
}

/** Mirrors mobile cook/kitchen/promo-codes/[id].tsx: one PromoDraft. */
function PromoForm({
  existing,
  kitchenId,
}: {
  existing?: PromoCode
  kitchenId: string
}) {
  const router = useRouter()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<PromoDraft>(() =>
    existing ? promoToDraft(existing) : EMPTY_PROMO_DRAFT,
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [deleting, setDeleting] = useState(false)

  function set<TKey extends keyof PromoDraft>(
    key: TKey,
    value: PromoDraft[TKey],
  ) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const problem = draftPromoError(draft)
  const value = draftValue(draft)
  const endOptions =
    draft.end === 'keep' && draft.endsAt
      ? [
          {
            value: 'keep' as const,
            label: `Ends ${formatEnds(draft.endsAt)}`,
          },
          ...END_OPTIONS,
        ]
      : END_OPTIONS
  const perCustomer = [
    ...new Set([...PER_CUSTOMER, draft.perCustomerLimit]),
  ].sort((a, b) => a - b)

  async function onSave() {
    if (problem) {
      setShowErrors(true)
      setError(problem)
      return
    }
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      if (existing) {
        await updatePromoCode(existing.id, draft)
        toast.success('Promo code saved')
      } else {
        await createPromoCode(kitchenId, draft)
        toast.success(`${normalizePromoCode(draft.code)} is live`)
      }
      await router.invalidate()
      await navigate({ to: '/cook/promo-codes' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the code')
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to="/cook/promo-codes"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"
      >
        <ArrowLeftIcon size={14} /> Promo codes
      </Link>
      <PageHeader
        title={existing ? existing.code : 'New promo code'}
        description="Customers type the code at checkout for money off the food."
        actions={
          <>
            {existing && !existing.hasOrders ? (
              <Button
                variant="ghost"
                icon={<TrashIcon size={16} />}
                onClick={() => setDeleting(true)}
              >
                Delete
              </Button>
            ) : null}
            <Button disabled={saving} onClick={() => void onSave()}>
              {saving ? 'Saving...' : existing ? 'Save changes' : 'Create code'}
            </Button>
          </>
        }
      />
      <FormError message={error} />
      {error ? <div className="h-4" /> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 p-5">
            <TextField
              label="Code"
              required
              value={draft.code}
              onChange={(e) =>
                set(
                  'code',
                  normalizePromoCode(e.target.value)
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 20),
                )
              }
              placeholder="JOLLOF15"
              autoComplete="off"
              hint="4 to 20 letters or numbers. Codes are unique across Potlly."
              error={
                showErrors && problem?.startsWith('Codes')
                  ? '4 to 20 letters or numbers'
                  : undefined
              }
            />
            <ChoiceGroup<PromoKind>
              label="Discount"
              value={draft.kind}
              onChange={(kind) => setDraft((d) => ({ ...d, kind, value: '' }))}
              options={[
                {
                  value: 'percent',
                  label: 'Percent off',
                  description: 'Like 15% off the food',
                },
                {
                  value: 'amount',
                  label: 'Dollar amount off',
                  description: 'Like $5 off the food',
                },
              ]}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={
                  draft.kind === 'percent'
                    ? 'Percent off (1 to 100)'
                    : 'Amount off (CAD)'
                }
                required
                inputMode={draft.kind === 'percent' ? 'numeric' : 'decimal'}
                value={draft.value}
                onChange={(e) =>
                  set(
                    'value',
                    draft.kind === 'percent'
                      ? e.target.value.replace(/[^0-9]/g, '').slice(0, 3)
                      : sanitizePriceInput(e.target.value),
                  )
                }
                placeholder={draft.kind === 'percent' ? '15' : '5.00'}
                error={
                  showErrors && value === undefined
                    ? draft.kind === 'percent'
                      ? 'Enter 1 to 100'
                      : 'Enter $1 to $1,000'
                    : undefined
                }
              />
              <TextField
                label="Minimum food order (optional)"
                inputMode="decimal"
                value={draft.minSubtotal}
                onChange={(e) =>
                  set('minSubtotal', sanitizePriceInput(e.target.value))
                }
                placeholder="No minimum"
              />
            </div>
            <p className="text-xs text-fg-muted">
              Taken off the food only, never the delivery fee.
            </p>
          </Card>

          <Card className="flex flex-col gap-4 p-5">
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium text-fg">
                Uses per customer
              </legend>
              <Pills
                options={perCustomer.map((n) => ({
                  value: n,
                  label: n === 1 ? 'Once' : `${n} times`,
                }))}
                value={draft.perCustomerLimit}
                onChange={(n) => set('perCustomerLimit', n)}
              />
            </fieldset>
            <TextField
              label="Total uses across all customers (optional)"
              inputMode="numeric"
              value={draft.maxUses}
              onChange={(e) =>
                set(
                  'maxUses',
                  e.target.value.replace(/[^0-9]/g, '').slice(0, 6),
                )
              }
              placeholder="Unlimited"
            />
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium text-fg">
                Ends
              </legend>
              <Pills
                options={endOptions}
                value={draft.end}
                onChange={(end) => set('end', end)}
              />
            </fieldset>
            <p className="text-xs text-fg-muted">
              A declined or cancelled order gives its use back.
            </p>
          </Card>

          <Card className="flex flex-col gap-4 p-5">
            <TextField
              label="Private note (optional)"
              value={draft.label}
              onChange={(e) => set('label', e.target.value)}
              maxLength={PROMO_LABEL_MAX}
              placeholder="Instagram launch post"
              hint="Only you see this, like where you shared the code."
            />
            <Toggle
              label="Active"
              description="Pause it any time without losing its history."
              checked={draft.isActive}
              onChange={(v) => set('isActive', v)}
            />
            {existing?.hasOrders ? (
              <p className="text-xs text-fg-muted">
                This code has been used on orders, so it can't be deleted.
                Switch off Active to pause it.
              </p>
            ) : null}
          </Card>
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <Card className="flex flex-col gap-1.5 p-5">
            <p className="text-xs text-fg-muted">Customers will see</p>
            {value !== undefined && draft.code.length >= 4 ? (
              <>
                <p className="font-display text-lg font-semibold tracking-wide text-fg">
                  {normalizePromoCode(draft.code)}
                </p>
                <p className="text-sm text-fg">
                  {describePromo({
                    kind: draft.kind,
                    value,
                    minSubtotal: centsFromInput(draft.minSubtotal) ?? 0,
                  })}
                </p>
                {draft.kind === 'percent' ? (
                  <p className="text-[13px] text-fg-muted">
                    On a {formatPrice(4000)} order that's{' '}
                    {formatPrice(
                      promoDiscount({ kind: 'percent', value }, 4000),
                    )}{' '}
                    off.
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-fg-muted">
                Add a code and a discount to preview it.
              </p>
            )}
          </Card>
        </aside>
      </div>

      {existing ? (
        <DeleteDialog
          code={existing}
          open={deleting}
          onClose={() => setDeleting(false)}
        />
      ) : null}
    </div>
  )
}

function Pills<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-full border px-3 py-1.5 text-sm transition-colors',
            value === o.value
              ? 'border-brand bg-brand-soft text-fg'
              : 'border-line text-fg-muted hover:border-line-strong hover:text-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function DeleteDialog({
  code,
  open,
  onClose,
}: {
  code: PromoCode
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await deletePromoCode(code.id)
      toast.success('Promo code deleted')
      await router.invalidate()
      await navigate({ to: '/cook/promo-codes' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete it')
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete promo code"
      description={`Delete ${code.code}? Orders that already used it keep their discount.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => void confirm()}
          >
            {busy ? 'Deleting...' : 'Delete'}
          </Button>
        </>
      }
    >
      <FormError message={error} />
    </Modal>
  )
}

function formatEnds(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}
