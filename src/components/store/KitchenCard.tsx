import { Link } from '@tanstack/react-router'
import { MapPinIcon } from '@phosphor-icons/react'
import { Badge } from '../ui/Badge'
import { SaveButton } from './SaveButton'
import { FoodThumb, Rating, toneFor } from '../domain'
import { formatFeeRange } from '#/lib/format'
import { isOpenNow } from '#/lib/ordering-schedule'
import type { Kitchen } from '#/lib/catalog'

export function KitchenCard({ kitchen }: { kitchen: Kitchen }) {
  const open = isOpenNow(kitchen)
  return (
    <div className="relative">
      <Link
        to="/kitchen/$id"
        params={{ id: kitchen.id }}
        className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface-raised transition-colors duration-200 hover:border-line-strong"
      >
        <div className="relative overflow-hidden">
          <FoodThumb
            label={kitchen.name}
            src={kitchen.imageUrl}
            tone={toneFor(kitchen.id)}
            className="aspect-16/10 w-full transition-transform duration-500 ease-out-soft group-hover:scale-[1.02]"
          />
          {!open ? (
            <span className="absolute top-2 left-2 sm:top-3 sm:left-3">
              <Badge className="bg-black/60 text-white">
                {kitchen.acceptsPreorders
                  ? 'Pre-orders only now'
                  : 'Closed now'}
              </Badge>
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3 sm:gap-1.5 sm:p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-[15px] leading-snug sm:text-[17px] font-semibold tracking-tight text-fg">
              {kitchen.name}
            </h3>
            {kitchen.ratingCount > 0 ? <Rating value={kitchen.rating} /> : null}
          </div>
          {kitchen.tagline ? (
            <p className="line-clamp-2 text-sm text-fg-muted">
              {kitchen.tagline}
            </p>
          ) : null}
          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-1.5 text-xs sm:pt-2 sm:text-[13px] text-fg-muted">
            {kitchen.area ? (
              <span className="inline-flex items-center gap-1">
                <MapPinIcon size={13} />
                {kitchen.area}
              </span>
            ) : null}
            {kitchen.offersDelivery ? (
              <span>
                Delivery{' '}
                {formatFeeRange(kitchen.deliveryFee, kitchen.deliveryFeeMax)}
              </span>
            ) : (
              <span>Pickup only</span>
            )}
          </div>
        </div>
      </Link>
      {/* Sibling of the link, not inside it: a button can't nest in an anchor. */}
      <SaveButton
        kind="kitchen"
        id={kitchen.id}
        name={kitchen.name}
        className="absolute top-2 right-2 bg-black/45 !text-white backdrop-blur-sm sm:top-3 sm:right-3"
      />
    </div>
  )
}
