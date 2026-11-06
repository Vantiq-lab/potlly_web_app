import { useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  ImageSquareIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { SelectField, TextArea, TextField, Toggle } from '#/components/ui/Field'
import { CATEGORIES } from '#/lib/catalog-constants'
import {
  centsFromInput,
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
  const [price, setPrice] = useState(
    dish ? priceInputFromCents(dish.price) : '',
  )
  const [available, setAvailable] = useState(dish?.available ?? true)
  const cents = centsFromInput(price)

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
            <Button disabled={price !== '' && cents === undefined}>
              Save dish
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-4 p-5">
          <TextField
            label="Dish name"
            defaultValue={dish?.name}
            placeholder="Egusi soup with assorted meat"
          />
          <TextArea
            label="Description"
            defaultValue={dish?.description}
            hint="What's in it, how spicy it is, and anything customers should know about allergens."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Price (CAD)"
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
            <TextField
              label="Portion"
              defaultValue={dish?.portion}
              placeholder="1 litre, 2 wraps, 6 sticks"
            />
          </div>
          <SelectField
            label="Category"
            defaultValue={dish?.category ?? CATEGORIES[0].slug}
          >
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </SelectField>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="mb-3 text-[15px] font-semibold text-fg">Photo</h2>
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
