import { Link } from '@tanstack/react-router'
import { ArrowRightIcon, ChefHatIcon, MapPinIcon } from '@phosphor-icons/react'
import { SaveButton } from './SaveButton'
import { FoodThumb, Rating, toneFor } from '../domain'
import { cx } from '#/lib/cx'
import { formatFeeRange } from '#/lib/format'
import { isOpenNow } from '#/lib/ordering-schedule'
import type { Kitchen } from '#/lib/catalog'

/**
 * Kitchen card. Deliberately unlike DishCard: a horizontal "profile" row with
 * a small round avatar, no big photo and no add-to-cart button, so people read
 * it as a place to visit rather than something to order.
 */
export function KitchenCard({ kitchen }: { kitchen: Kitchen }) {
  const open = isOpenNow(kitchen)
  const status = open
    ? { label: 'Open now', dot: 'bg-positive', text: 'text-positive' }
    : kitchen.acceptsPreorders
      ? { label: 'Pre-orders only', dot: 'bg-warning', text: 'text-warning' }
      : { label: 'Closed now', dot: 'bg-fg-subtle', text: 'text-fg-muted' }

  return (
    <div className="relative h-full">
      <Link
        to="/kitchen/$id"
        params={{ id: kitchen.id }}
        className="group flex h-full flex-col gap-3 rounded-card border border-line bg-surface-raised p-4 pr-12 transition-colors duration-200 hover:border-line-strong"
      >
        <div className="flex items-center gap-3">
          <FoodThumb
            label={kitchen.name}
            src={kitchen.imageUrl}
            tone={toneFor(kitchen.id)}
            icon={ChefHatIcon}
            className="size-14 shrink-0 rounded-full ring-2 ring-line"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-base font-semibold tracking-tight text-fg group-hover:text-brand">
              {kitchen.name}
            </h3>
            <div className="mt-0.5 flex items-center gap-2 text-xs">
              {kitchen.ratingCount > 0 ? (
                <Rating
                  value={kitchen.rating}
                  count={kitchen.ratingCount}
                  className="text-xs"
                />
              ) : (
                <span className="text-fg-subtle">New kitchen</span>
              )}
            </div>
          </div>
        </div>

        {kitchen.tagline ? (
          <p className="line-clamp-2 text-sm text-fg-muted">
            {kitchen.tagline}
          </p>
        ) : null}

        <div className="mt-auto flex flex-col gap-1 text-xs text-fg-muted">
          {kitchen.area ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPinIcon size={13} className="shrink-0" />
              <span className="truncate">{kitchen.area}</span>
            </span>
          ) : null}
          <span>
            {kitchen.offersDelivery
              ? `Delivery ${formatFeeRange(kitchen.deliveryFee, kitchen.deliveryFeeMax)}`
              : 'Pickup only'}
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-line pt-3 text-xs font-medium">
          <span className={cx('inline-flex items-center gap-1.5', status.text)}>
            <span className={cx('size-2 rounded-full', status.dot)} />
            {status.label}
          </span>
          <span className="inline-flex items-center gap-1 text-brand">
            Visit kitchen
            <ArrowRightIcon
              size={13}
              weight="bold"
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </span>
        </div>
      </Link>
      {/* Sibling of the link, not inside it: a button can't nest in an anchor. */}
      <SaveButton
        kind="kitchen"
        id={kitchen.id}
        name={kitchen.name}
        className="absolute top-3 right-3"
      />
    </div>
  )
}
