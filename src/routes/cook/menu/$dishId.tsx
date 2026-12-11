import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  ImageSquareIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { SelectField, TextArea, TextField, Toggle } from '#/components/ui/Field'
import { activeDiscount } from '#/lib/catalog'
import { CATEGORIES } from '#/lib/catalog-constants'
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
  draftOptionsError,
  newOptionDraft,
} from '#/lib/chef-menu'
import type { DiscountEnd, OptionDraft } from '#/lib/chef-menu'
import { cx } from '#/lib/cx'
import {
  centsFromInput,
  formatPrice,
  priceInputFromCents,
  sanitizePriceInput,
} from '#/lib/format'
import { dishes } from '#/lib/mock'

export const Route = createFileRoute('/cook/menu/$dishId')({
  loader: ({ params }) => {
    if (params.dishId === 'new') return null
    const dish = dishes.find((d) => d.id === params.dishId)
    if (!dish) throw notFound()
    return dish
  },
  component: DishForm,
})

// TODO(data): insert/update dishes; photo upload to the dish-photos bucket.
function DishForm() {
  const dish = Route.useLoaderData()
  const [name, setName] = useState(dish?.name ?? '')
  const [price, setPrice] = useState(
    dish ? priceInputFromCents(dish.price) : '',
  )
  const [available, setAvailable] = useState(dish?.available ?? true)
  const cents = centsFromInput(price)

  // Sizes (mobile: the "Sold in sizes" section). The mock dishes have none.
  const [hasSizes, setHasSizes] = useState(false)
  const [options, setOptions] = useState<OptionDraft[]>([])
  const [optionsTitle, setOptionsTitle] = useState('')
  const optionsError = draftOptionsError({
    ...EMPTY_DRAFT,
    hasSizes,
    options,
    optionsTitle,
  })
  function toggleSizes(on: boolean) {
    setHasSizes(on)
    if (on && options.length === 0)
      setOptions([newOptionDraft(), newOptionDraft()])
  }
  function updateOption(key: string, patch: Partial<OptionDraft>) {
    setOptions((all) =>
      all.map((o) => (o.key === key ? { ...o, ...patch } : o)),
    )
  }
  // What the sale preview prices: each size, or the one price.
  const salePrices = hasSizes
    ? options.flatMap((o) => {
        const c = centsFromInput(o.price)
        return c ? [{ label: o.label.trim() || 'Size', cents: c }] : []
      })
    : cents !== undefined
      ? [{ label: '', cents }]
      : []

  // An expired sale loads as "not on sale", so saving clears it (as on mobile).
  const livePercent = dish
    ? activeDiscount({
        price: dish.price,
        discountPercent: dish.discountPercent ?? null,
        discountEndsAt: dish.discountEndsAt ?? null,
      })
    : null
  const [onSale, setOnSale] = useState(livePercent != null)
  const [percentText, setPercentText] = useState(
    livePercent != null ? String(livePercent) : '',
  )
  const [saleEnd, setSaleEnd] = useState<DiscountEnd>(
    livePercent != null && dish?.discountEndsAt ? 'keep' : 'none',
  )
  const saleDraft = {
    ...EMPTY_DRAFT,
    onSale,
    discountPercent: percentText,
    discountEnd: saleEnd,
    discountEndsAt: livePercent != null ? (dish?.discountEndsAt ?? null) : null,
  }
  const percent = draftDiscountPercent(saleDraft)
  const percentInvalid = onSale && percentText !== '' && percent === undefined
  const saleBlocksSave = onSale && percent === undefined
  const saleEndsAt = draftDiscountEndsAt(saleDraft)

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
              <Button variant="ghost" icon={<TrashIcon size={16} />}>
                Delete
              </Button>
            ) : null}
            <Button
              disabled={
                // Same rule as mobile's canSave: a name, a price (or valid
                // sizes) and, when on sale, a valid percent.
                name.trim() === '' ||
                (hasSizes ? optionsError !== null : cents === undefined) ||
                saleBlocksSave
              }
            >
              Save dish
            </Button>
          </>
        }
      />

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
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Egusi soup with assorted meat"
          />
          <TextArea
            label="Description (optional)"
            defaultValue={dish?.description}
            hint="What's in it, how spicy it is, and anything customers should know about allergens."
          />
          {hasSizes ? null : (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Price (CAD)"
                required
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(sanitizePriceInput(e.target.value))}
                placeholder="24.50"
                error={
                  price !== '' && cents === undefined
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
              checked={hasSizes}
              onChange={toggleSizes}
            />
            {hasSizes ? (
              <>
                <TextField
                  label="List name (optional)"
                  value={optionsTitle}
                  onChange={(e) => setOptionsTitle(e.target.value)}
                  maxLength={OPTIONS_TITLE_MAX}
                  placeholder="Size"
                />
                {options.map((o, i) => (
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
                          setOptions((all) =>
                            all.filter((x) => x.key !== o.key),
                          )
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
                {options.length < MAX_OPTIONS ? (
                  <Button
                    variant="secondary"
                    icon={<PlusIcon size={14} />}
                    onClick={() =>
                      setOptions((all) => [...all, newOptionDraft()])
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
            defaultValue={dish?.category ?? CATEGORIES[0].slug}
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
              checked={onSale}
              onChange={setOnSale}
            />
            {onSale ? (
              <>
                <div>
                  <p className="mb-2 text-sm font-medium text-fg">
                    Quick picks
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DISCOUNT_PRESETS.map((p) => (
                      <Chip
                        key={p}
                        active={percentText === String(p)}
                        onClick={() => setPercentText(String(p))}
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
                  value={percentText}
                  onChange={(e) =>
                    setPercentText(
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
                        active={saleEnd === o.value}
                        onClick={() => setSaleEnd(o.value)}
                      >
                        {o.label}
                      </Chip>
                    ))}
                    {dish?.discountEndsAt && livePercent != null ? (
                      <Chip
                        active={saleEnd === 'keep'}
                        onClick={() => setSaleEnd('keep')}
                      >
                        Ends {formatEnd(dish.discountEndsAt)}
                      </Chip>
                    ) : null}
                  </div>
                  {saleEndsAt && saleEnd !== 'keep' ? (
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
            <button
              type="button"
              className="flex aspect-4/3 w-full flex-col items-center justify-center gap-2 rounded-tile border border-dashed border-line-strong text-sm text-fg-muted transition-colors hover:border-brand hover:text-fg"
            >
              <ImageSquareIcon size={28} weight="light" />
              Upload a photo
              <span className="text-xs text-fg-subtle">
                JPG or PNG, landscape works best
              </span>
            </button>
          </Card>
          <Card className="p-5">
            <Toggle
              label="Available to order"
              description="Turn off when you've sold out for the day."
              checked={available}
              onChange={setAvailable}
            />
          </Card>
        </div>
      </div>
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
