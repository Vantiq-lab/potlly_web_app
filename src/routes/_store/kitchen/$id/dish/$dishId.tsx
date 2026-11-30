import { useEffect, useState } from 'react'
import {
  Link,
  createFileRoute,
  getRouteApi,
  notFound,
} from '@tanstack/react-router'
import { MinusIcon, PlusIcon } from '@phosphor-icons/react'
import { Button } from '#/components/ui/Button'
import { Badge } from '#/components/ui/Badge'
import { SaveButton } from '#/components/store/SaveButton'
import { SizePicker } from '#/components/store/SizePicker'
import { CATEGORY_ICONS, FoodThumb, Rating, toneFor } from '#/components/domain'
import { DiscountBadge, DishPrice } from '#/components/DishPrice'
import { DishReviewsSection } from '#/components/DishReviews'
import { useCart } from '#/lib/cart'
import { getCategory } from '#/lib/catalog-constants'
import type { KitchenPage } from '#/lib/catalog-server'
import {
  availableOptions,
  dishPrice,
  findOption,
  hasOptions,
  isDishAvailable,
  optionPrice,
} from '#/lib/catalog'
import type { DishReview } from '#/lib/dish-reviews'
import { fetchDishReviews } from '#/lib/dish-reviews-server'
import { formatPrice } from '#/lib/format'
import { recordDishReachView } from '#/lib/reach-analytics'

const kitchenRoute = getRouteApi('/_store/kitchen/$id')

/** The kitchen layout already loaded this kitchen's menu; reuse it instead of refetching. */
function kitchenData(
  matches: Array<{ routeId: string; loaderData?: unknown }>,
): KitchenPage | undefined {
  return matches.find((m) => m.routeId === '/_store/kitchen/$id')
    ?.loaderData as KitchenPage | undefined
}

export const Route = createFileRoute('/_store/kitchen/$id/dish/$dishId')({
  head: ({ matches, params }) => {
    const page = kitchenData(matches)
    const dish = page?.dishes.find((d) => d.id === params.dishId)
    if (!page || !dish) return {}
    const description =
      `${dish.description} ${hasOptions(dish) ? 'From ' : ''}${formatPrice(dishPrice(dish))} at ${page.kitchen.name} on Potlly.`.trim()
    return {
      meta: [
        { title: `${dish.name} | ${page.kitchen.name} | Potlly` },
        { name: 'description', content: description },
        { property: 'og:title', content: dish.name },
        { property: 'og:description', content: description },
        ...(dish.imageUrl
          ? [{ property: 'og:image', content: dish.imageUrl }]
          : []),
      ],
    }
  },
  // Reviews are an extra: the page still renders if they can't load.
  loader: async ({ params }): Promise<DishReview[]> => {
    try {
      return await fetchDishReviews({ data: params.dishId })
    } catch {
      return []
    }
  },
  component: DishPage,
})

function DishPage() {
  const { dishId } = Route.useParams()
  const reviews = Route.useLoaderData()
  const { kitchen: k, dishes } = kitchenRoute.useLoaderData()
  const dish = dishes.find((d) => d.id === dishId)
  const { add, kitchenId } = useCart()
  const [qty, setQty] = useState(1)
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null)
  // One dish view per browser, dish and UTC day (lib/reach-analytics.ts).
  useEffect(() => {
    if (dish) recordDishReachView(dish.id)
  }, [dish])
  if (!dish) throw notFound()
  const replacing = kitchenId !== null && kitchenId !== dish.kitchenId
  const available = isDishAvailable(dish)
  // With only one size left it's picked for them; a pick that sells out falls back to none.
  const openOptions = availableOptions(dish)
  const picked = findOption(dish, pickedOptionId)
  const option = picked?.available
    ? picked
    : openOptions.length === 1
      ? openOptions[0]
      : undefined
  const needsSize = hasOptions(dish) && !option
  const unitPrice = option ? optionPrice(dish, option) : dishPrice(dish)

  return (
    <>
      <div className="grid gap-8 md:grid-cols-2">
        <FoodThumb
          label={dish.name}
          src={dish.imageUrl}
          tone={toneFor(dish.kitchenId)}
          icon={CATEGORY_ICONS[dish.categorySlug]}
          className="aspect-square w-full rounded-[1.25rem]"
        />
        <div className="flex flex-col">
          <Badge className="self-start">
            {getCategory(dish.categorySlug)?.label ?? 'Dish'}
          </Badge>
          <div className="mt-3 flex items-start justify-between gap-3">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-fg">
              {dish.name}
            </h2>
            <SaveButton
              kind="dish"
              id={dish.id}
              name={dish.name}
              className="mt-1 border border-line"
            />
          </div>
          {/* The dish's own rating; until it has one, the kitchen's, labelled. */}
          {dish.ratingCount > 0 ? (
            <Rating
              value={dish.rating}
              count={dish.ratingCount}
              className="mt-2"
            />
          ) : k.ratingCount > 0 ? (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-fg-muted">
              <Rating value={k.rating} count={k.ratingCount} />
              <span>Kitchen</span>
            </p>
          ) : null}
          {dish.description ? (
            <p className="mt-4 max-w-prose text-fg">{dish.description}</p>
          ) : null}
          <p className="mt-6 flex flex-wrap items-center gap-3">
            <DishPrice
              dish={
                option ? { ...dish, price: option.price, options: [] } : dish
              }
              quantity={qty}
              className="font-display text-3xl"
              wasClassName="text-base"
            />
            <DiscountBadge dish={dish} className="text-sm" />
          </p>
          {available && hasOptions(dish) ? (
            <div className="mt-6">
              <SizePicker
                dish={dish}
                value={option?.id ?? null}
                onChange={setPickedOptionId}
              />
            </div>
          ) : null}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-line">
              <button
                type="button"
                aria-label="Fewer"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex size-10 items-center justify-center text-fg-muted hover:text-fg"
              >
                <MinusIcon size={15} />
              </button>
              <span
                className="w-8 text-center font-semibold tabular-nums"
                aria-live="polite"
              >
                {qty}
              </span>
              <button
                type="button"
                aria-label="More"
                onClick={() => setQty((q) => q + 1)}
                className="flex size-10 items-center justify-center text-fg-muted hover:text-fg"
              >
                <PlusIcon size={15} />
              </button>
            </div>
            <Button
              disabled={!available || needsSize}
              onClick={() => add(dish, k, qty, option)}
              className="h-11 rounded-full px-6"
            >
              {!available
                ? 'Sold out today'
                : needsSize
                  ? `Choose ${dish.optionsTitle.toLowerCase() === 'size' ? 'a size' : 'an option'}`
                  : `Add to cart · ${formatPrice(unitPrice * qty)}`}
            </Button>
          </div>
          {replacing ? (
            <p className="mt-3 text-sm text-warning">
              Your cart has dishes from another kitchen. Adding this asks to
              start a new cart.
            </p>
          ) : null}
          <Link
            to="/kitchen/$id/menu"
            params={{ id: k.id }}
            className="mt-8 text-sm font-medium text-brand"
          >
            Back to {k.name}'s menu
          </Link>
        </div>
      </div>
      <DishReviewsSection reviews={reviews} />
    </>
  )
}
