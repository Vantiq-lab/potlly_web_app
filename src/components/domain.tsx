/** Potlly-specific display pieces shared by the storefront and the chef console. */
import {
  BowlFoodIcon,
  CookingPotIcon,
  FireIcon,
  HamburgerIcon,
  StarIcon,
  WineIcon,
  GrainsIcon,
  CircleIcon,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { Badge } from './ui/Badge'
import type { Tone } from './ui/Badge'
import { cx } from '#/lib/cx'
import type { OrderStatus } from '#/lib/ordering'

export const STATUS_META: Record<OrderStatus, { label: string; tone: Tone }> = {
  requested: { label: 'Requested', tone: 'warning' },
  accepted: { label: 'Accepted', tone: 'info' },
  preparing: { label: 'Preparing', tone: 'brand' },
  ready: { label: 'Ready', tone: 'positive' },
  completed: { label: 'Completed', tone: 'neutral' },
  declined: { label: 'Declined', tone: 'negative' },
  cancelled: { label: 'Cancelled', tone: 'negative' },
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status]
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

/** Phosphor glyph per category slug (mobile uses Ionicons names in CATEGORIES). */
export const CATEGORY_ICONS: Record<string, Icon> = {
  'rice-grains': GrainsIcon,
  'soups-stews': FireIcon,
  swallow: CircleIcon,
  'grills-suya': CookingPotIcon,
  snacks: HamburgerIcon,
  drinks: WineIcon,
}

export type ThumbTone = 'brand' | 'accent' | 'promo'

const toneBg: Record<ThumbTone, string> = {
  brand: 'bg-[linear-gradient(135deg,#f02a1b,#faa307)]',
  accent: 'bg-[linear-gradient(135deg,#faa307,#c72316)]',
  promo: 'bg-[linear-gradient(135deg,#3d0a13,#f02a1b)]',
}

/**
 * Stand-in for a kitchen or dish photo until storage URLs are wired up
 * (buckets: kitchen-photos, dish-photos).
 */
/** Stable placeholder colour per id, so a kitchen without a photo always looks the same. */
export function toneFor(id: string): ThumbTone {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return (['brand', 'accent', 'promo'] as const)[h % 3]
}

export function FoodThumb({
  tone = 'brand',
  src,
  className,
  icon: IconCmp = BowlFoodIcon,
  label,
}: {
  tone?: ThumbTone
  /** Public storage URL (kitchen-photos / dish-photos). Falls back to the placeholder. */
  src?: string
  className?: string
  icon?: Icon
  label: string
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={label}
        loading="lazy"
        decoding="async"
        className={cx('bg-surface-hover object-cover', className)}
      />
    )
  }
  return (
    <div
      role="img"
      aria-label={label}
      className={cx(
        'relative flex items-center justify-center overflow-hidden text-white/85',
        toneBg[tone],
        className,
      )}
    >
      <IconCmp weight="light" className="size-1/3 max-h-16 max-w-16" />
    </div>
  )
}

export function Rating({
  value,
  count,
  className,
}: {
  value: number
  count?: number
  className?: string
}) {
  return (
    <span className={cx('inline-flex items-center gap-1 text-sm', className)}>
      <StarIcon weight="fill" className="size-3.5 text-accent" />
      <span className="font-semibold text-fg tabular-nums">
        {value.toFixed(1)}
      </span>
      {count !== undefined ? (
        <span className="text-fg-muted tabular-nums">({count})</span>
      ) : null}
    </span>
  )
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span
      className="inline-flex gap-0.5"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon
          key={n}
          size={size}
          weight={n <= value ? 'fill' : 'regular'}
          className={n <= value ? 'text-accent' : 'text-fg-subtle'}
        />
      ))}
    </span>
  )
}

/** Short time like "4:42 PM" in the viewer's locale (placeholder data has no TZ). */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-CA', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
