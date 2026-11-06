import { Link } from '@tanstack/react-router'
import { MapPinIcon } from '@phosphor-icons/react'
import { Badge } from '../ui/Badge'
import { FoodThumb, Rating } from '../domain'
import { formatFeeRange } from '#/lib/format'
import type { Kitchen } from '#/lib/mock'

export function KitchenCard({ kitchen }: { kitchen: Kitchen }) {
  return (
    <Link
      to="/kitchen/$id"
      params={{ id: kitchen.id }}
      className="group flex flex-col overflow-hidden rounded-card border border-line bg-surface-raised transition-colors duration-200 hover:border-line-strong"
    >
      <div className="relative">
        <FoodThumb
          label={kitchen.name}
          tone={kitchen.tone}
          className="aspect-16/10 transition-transform duration-500 ease-out-soft group-hover:scale-[1.02]"
        />
        {!kitchen.isOpen ? (
          <span className="absolute top-3 left-3">
            <Badge className="bg-black/60 text-white">Closed now</Badge>
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-[17px] leading-snug font-semibold tracking-tight text-fg">
            {kitchen.name}
          </h3>
          <Rating value={kitchen.rating} />
        </div>
        <p className="line-clamp-2 text-sm text-fg-muted">{kitchen.tagline}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-[13px] text-fg-muted">
          <span className="inline-flex items-center gap-1">
            <MapPinIcon size={13} />
            {kitchen.area}
          </span>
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
  )
}
