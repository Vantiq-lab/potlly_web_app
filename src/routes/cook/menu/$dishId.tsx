import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Link,
  createFileRoute,
  getRouteApi,
  notFound,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  ImageSquareIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { FormError } from '#/components/ui/FormError'
import { Modal } from '#/components/ui/Modal'
import { SelectField, TextArea, TextField, Toggle } from '#/components/ui/Field'
import type { Dish } from '#/lib/catalog'
import { CATEGORIES } from '#/lib/catalog-constants'
import { fetchMyDishes } from '#/lib/catalog-server'
import {
  DISCOUNT_MAX,
  DISCOUNT_MIN,
  DISCOUNT_PRESETS,
  EMPTY_DRAFT,
  MAX_OPTIONS,
  OPTIONS_TITLE_MAX,
  OPTION_LABEL_MAX,
  draftDiscountEndsAt,
  draftDiscountPercent,
  draftFromDish,
  draftOptionsError,
  newOptionDraft,
} from '#/lib/chef-menu'
import type { DiscountEnd, DishDraft, OptionDraft } from '#/lib/chef-menu'
import { addDish, deleteDish, updateDish } from '#/lib/chef-menu-client'
import { cx } from '#/lib/cx'
import { centsFromInput, formatPrice, sanitizePriceInput } from '#/lib/format'

export const Route = createFileRoute('/cook/menu/$dishId')({
  loader: async ({ params }) => {
    if (params.dishId === 'new') return null
    // Only the chef's own dishes: an id from another kitchen is a 404.
    const dish = (await fetchMyDishes()).find((d) => d.id === params.dishId)
    if (!dish) throw notFound()
    return dish
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData ? loaderData.name : 'New dish'} | Potlly` }],
  }),
  notFoundComponent: () => (
    <Card className="mx-auto max-w-4xl p-6">
      <p className="text-sm font-medium text-fg">Dish not found</p>
      <p className="mt-1 text-sm text-fg-muted">
        It may have been deleted.{' '}
        <Link to="/cook/menu" className="font-medium text-brand">
          Back to your dishes
        </Link>
      </p>
    </Card>
  ),
  component: DishPage,
})

const cookRoute = getRouteApi('/cook')

function DishPage() {
  const dish = Route.useLoaderData()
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
    <DishForm
      key={dish?.id ?? 'new'}
      dish={dish ?? undefined}
      kitchenId={kitchen.id}
    />
  )
}

/**
 * Mirrors mobile cook/menu/[dishId].tsx: one DishDraft, saved through
 * addDish / updateDish (chef-menu-client.ts), photo uploaded to dish-photos.
 */
function DishForm({ dish, kitchenId }: { dish?: Dish; kitchenId: string }) {
  const router = useRouter()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<DishDraft>(() =>
    dish ? draftFromDish(dish) : EMPTY_DRAFT,
  )
  /** A newly picked photo, uploaded on save. `draft.photoUri` previews it. */
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  function set<TKey extends keyof DishDraft>(
    key: TKey,
    value: DishDraft[TKey],
  ) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const cents = centsFromInput(draft.price)
  const optionsError = draftOptionsError(draft)
  const percent = draftDiscountPercent(draft)
  const percentInvalid =
    draft.onSale && draft.discountPercent !== '' && percent === undefined
  const saleBlocksSave = draft.onSale && percent === undefined
  const saleEndsAt = draftDiscountEndsAt(draft)
  // Same rule as mobile's canSave: a name, a price above zero (or valid
  // sizes) and, when on sale, a valid percent.
  const priced = draft.hasSizes
    ? optionsError === null
    : cents !== undefined && cents > 0
  const canSave = draft.name.trim().length > 0 && priced && !saleBlocksSave

  function toggleSizes(on: boolean) {
    setDraft((d) => ({
      ...d,
      hasSizes: on,
      options:
        on && d.options.length === 0
          ? [newOptionDraft(), newOptionDraft()]
          : d.options,
    }))
  }
  function updateOption(key: string, patch: Partial<OptionDraft>) {
    setDraft((d) => ({
      ...d,
      options: d.options.map((o) => (o.key === key ? { ...o, ...patch } : o)),
    }))
  }
  // What the sale preview prices: each size, or the one price.
  const salePrices = draft.hasSizes
    ? draft.options.flatMap((o) => {
        const c = centsFromInput(o.price)
        return c ? [{ label: o.label.trim() || 'Size', cents: c }] : []
      })
    : cents
      ? [{ label: '', cents }]
      : []

  async function onSave() {
    if (!canSave || saving) return
    setSaving(true)
    setError(null)
    try {
      if (dish) {
        await updateDish(dish.id, kitchenId, draft, photoFile)
        toast.success('Changes saved')
      } else {
        await addDish(kitchenId, draft, photoFile)
        toast.success('Dish added')
      }
      await router.invalidate()
      await navigate({ to: '/cook/menu' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the dish')
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to="/cook/menu"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"
      >
        <ArrowLeftIcon size={14} /> Dishes
      </Link>
      <PageHeader
        title={dish ? dish.name : 'New dish'}
        description={
          dish
            ? 'Changes show on your menu as soon as you save.'
            : 'Add a dish customers can order.'
        }
        actions={
          <>
            {dish ? (
              <Button
                variant="ghost"
                icon={<TrashIcon size={16} />}
                onClick={() => setDeleting(true)}
              >
                Delete
              </Button>
            ) : null}
            <Button disabled={!canSave || saving} onClick={() => void onSave()}>
              {saving ? 'Saving...' : dish ? 'Save changes' : 'Add dish'}
            </Button>
          </>
        }
      />
      <FormError message={error} />
      {error ? <div className="h-4" /> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-4 p-5">
          <p className="text-xs text-fg-muted">
            Fields marked{' '}
            <span aria-hidden="true" className="text-negative">
              *
            </span>
            <span className="sr-only">with an asterisk</span> are required.
          </p>
          <TextField
            label="Dish name"
            required
            value={draft.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="Egusi soup with assorted meat"
          />
          <TextArea
            label="Description (optional)"
            value={draft.description}
            onChange={(e) => set('description', e.target.value)}
            hint="What's in it, how spicy it is, and anything customers should know about allergens."
          />
          {draft.hasSizes ? null : (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Price (CAD)"
                required
                inputMode="decimal"
                value={draft.price}
                onChange={(e) =>
                  set('price', sanitizePriceInput(e.target.value))
                }
                placeholder="24.50"
                error={
                  draft.price !== '' && (cents === undefined || cents === 0)
                    ? 'Enter a price like 24.50'
                    : undefined
                }
              />
            </div>
          )}

          <div className="flex flex-col gap-4 border-t border-line pt-4">
            <Toggle
              label="Sold in sizes"
              description="Like a 2.2L bowl, small tray and large tray, each with its own price."
              checked={draft.hasSizes}
              onChange={toggleSizes}
            />
            {draft.hasSizes ? (
              <>
                <TextField
                  label="List name (optional)"
                  value={draft.optionsTitle}
                  onChange={(e) => set('optionsTitle', e.target.value)}
                  maxLength={OPTIONS_TITLE_MAX}
                  placeholder="Size"
                />
                {draft.options.map((o, i) => (
                  <div
                    key={o.key}
                    className="flex flex-col gap-3 rounded-tile border border-line p-3"
                  >
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                      <TextField
                        label={`Size ${i + 1}`}
                        required
                        value={o.label}
                        onChange={(e) =>
                          updateOption(o.key, { label: e.target.value })
                        }
                        maxLength={OPTION_LABEL_MAX}
                        placeholder={
                          i === 0
                            ? 'Small Tray'
                            : i === 1
                              ? 'Large Tray'
                              : 'Name'
                        }
                      />
                      <TextField
                        label="Price (CAD)"
                        required
                        inputMode="decimal"
                        value={o.price}
                        onChange={(e) =>
                          updateOption(o.key, {
                            price: sanitizePriceInput(e.target.value),
                          })
                        }
                        placeholder="60"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-2 text-sm text-fg-muted">
                        <input
                          type="checkbox"
                          checked={!o.available}
                          onChange={(e) =>
                            updateOption(o.key, {
                              available: !e.target.checked,
                            })
                          }
                          className="accent-brand"
                        />
                        Sold out
                      </label>
                      <Button
                        variant="ghost"
                        icon={<TrashIcon size={14} />}
                        onClick={() =>
                          set(
                            'options',
                            draft.options.filter((x) => x.key !== o.key),
                          )
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
                {draft.options.length < MAX_OPTIONS ? (
                  <Button
                    variant="secondary"
                    icon={<PlusIcon size={14} />}
                    onClick={() =>
                      set('options', [...draft.options, newOptionDraft()])
                    }
                    className="self-start"
                  >
                    Add size
                  </Button>
                ) : null}
                <p className="text-xs text-fg-muted">
                  {optionsError ??
                    'Customers pick one. Your menu shows the lowest price as "From".'}
                </p>
              </>
            ) : null}
          </div>
          <SelectField
            label="Category"
            required
            value={draft.categorySlug}
            onChange={(e) => set('categorySlug', e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </SelectField>

          <div className="flex flex-col gap-4 border-t border-line pt-4">
            <Toggle
              label="On sale"
              description="Take a percentage off this dish. Customers see the old price struck through."
              checked={draft.onSale}
              onChange={(v) => set('onSale', v)}
            />
            {draft.onSale ? (
              <>
                <div>
                  <p className="mb-2 text-sm font-medium text-fg">
                    Quick picks
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DISCOUNT_PRESETS.map((p) => (
                      <Chip
                        key={p}
                        active={draft.discountPercent === String(p)}
                        onClick={() => set('discountPercent', String(p))}
                      >
                        {p}%
                      </Chip>
                    ))}
                  </div>
                </div>
                <TextField
                  label="Percent off"
                  required
                  inputMode="numeric"
                  value={draft.discountPercent}
                  onChange={(e) =>
                    set(
                      'discountPercent',
                      e.target.value.replace(/\D/g, '').slice(0, 2),
                    )
                  }
                  placeholder="20"
                  error={
                    percentInvalid
                      ? `Enter a whole number from ${DISCOUNT_MIN} to ${DISCOUNT_MAX}`
                      : undefined
                  }
                />
                <div>
                  <p className="mb-2 text-sm font-medium text-fg">How long</p>
                  <div className="flex flex-wrap gap-2">
                    {SALE_ENDS.map((o) => (
                      <Chip
                        key={o.value}
                        active={draft.discountEnd === o.value}
                        onClick={() => set('discountEnd', o.value)}
                      >
                        {o.label}
                      </Chip>
                    ))}
                    {draft.discountEndsAt ? (
                      <Chip
                        active={draft.discountEnd === 'keep'}
                        onClick={() => set('discountEnd', 'keep')}
                      >
                        Ends {formatEnd(draft.discountEndsAt)}
                      </Chip>
                    ) : null}
                  </div>
                  {saleEndsAt && draft.discountEnd !== 'keep' ? (
                    <p className="mt-2 text-xs text-fg-muted">
                      Ends {formatEnd(saleEndsAt)} at 11:59 pm.
                    </p>
                  ) : null}
                </div>
                {percent !== undefined && salePrices.length ? (
                  <div className="flex flex-col gap-1 rounded-tile bg-brand-soft px-3 py-2 text-sm text-fg">
                    {salePrices.map((p, i) => (
                      <p key={`${i}-${p.label}`}>
                        {p.label ? `${p.label}: customers` : 'Customers'} pay{' '}
                        <strong className="text-brand">
                          {formatPrice(
                            Math.round((p.cents * (100 - percent)) / 100),
                          )}
                        </strong>{' '}
                        instead of {formatPrice(p.cents)}.
                      </p>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="mb-3 text-[15px] font-semibold text-fg">
              Photo{' '}
              <span className="font-normal text-fg-muted">(optional)</span>
            </h2>
            <DishPhotoPicker
              photoUri={draft.photoUri}
              onPick={(file) => {
                setPhotoFile(file)
                set('photoUri', URL.createObjectURL(file))
              }}
              onRemove={() => {
                setPhotoFile(null)
                set('photoUri', undefined)
              }}
            />
          </Card>
          <Card className="p-5">
            <Toggle
              label="Available to order"
              description="Turn off when you've sold out for the day."
              checked={draft.available}
              onChange={(v) => set('available', v)}
            />
          </Card>
        </div>
      </div>

      {dish ? (
        <DeleteDialog
          dish={dish}
          open={deleting}
          onClose={() => setDeleting(false)}
        />
      ) : null}
    </div>
  )
}

const SALE_ENDS: { value: DiscountEnd; label: string }[] = [
  { value: 'none', label: 'No end date' },
  { value: 'today', label: 'Ends tonight' },
  { value: '3days', label: '3 days' },
  { value: '7days', label: '7 days' },
]

function formatEnd(iso: string) {
  return new Date(iso).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
  })
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'h-8 rounded-full border px-3 text-[13px] font-medium transition-colors',
        active
          ? 'border-brand bg-brand-soft text-brand'
          : 'border-line text-fg-muted hover:border-line-strong hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}

/**
 * Picks a photo from the computer (click or drop) and previews it. The file
 * is uploaded to the dish-photos bucket when the dish is saved.
 */
function DishPhotoPicker({
  photoUri,
  onPick,
  onRemove,
}: {
  photoUri?: string
  onPick: (file: File) => void
  onRemove: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Free a preview's object URL once it's replaced or the page unmounts.
  useEffect(
    () => () => {
      if (photoUri?.startsWith('blob:')) URL.revokeObjectURL(photoUri)
    },
    [photoUri],
  )

  function pick(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file, like a JPG or PNG.')
      return
    }
    setError(null)
    onPick(file)
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          pick(e.dataTransfer.files[0])
        }}
        className={cx(
          'relative flex aspect-4/3 w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-tile border border-dashed text-sm text-fg-muted transition-colors hover:border-brand hover:text-fg',
          dragging ? 'border-brand bg-brand-soft' : 'border-line-strong',
        )}
      >
        {photoUri ? (
          <>
            <img
              src={photoUri}
              alt="Dish photo"
              className="absolute inset-0 size-full object-cover"
            />
            <span className="relative mt-auto mb-3 rounded-control bg-black/60 px-3 py-1.5 text-[13px] font-medium text-white">
              Change photo
            </span>
          </>
        ) : (
          <>
            <ImageSquareIcon size={28} weight="light" />
            Upload a photo
            <span className="text-xs text-fg-subtle">
              Click or drop a file. JPG or PNG, landscape works best
            </span>
          </>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0])
          // Lets the same file be picked again after Remove.
          e.target.value = ''
        }}
      />
      {error ? <p className="text-xs text-negative">{error}</p> : null}
      {photoUri ? (
        <button
          type="button"
          onClick={onRemove}
          className="self-start text-[13px] font-medium text-negative hover:underline"
        >
          Remove photo
        </button>
      ) : null}
    </div>
  )
}

function DeleteDialog({
  dish,
  open,
  onClose,
}: {
  dish: Dish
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
      await deleteDish(dish.id)
      toast.success('Dish deleted')
      onClose()
      await router.invalidate()
      await navigate({ to: '/cook/menu' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the dish')
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete dish"
      description={`Remove "${dish.name}" from your menu? Past orders keep it.`}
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
