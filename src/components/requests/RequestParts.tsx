import { Link } from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'
import {
  BalloonIcon,
  CalendarBlankIcon,
  CaretRightIcon,
  ChatTextIcon,
  ConfettiIcon,
  ForkKnifeIcon,
  GiftIcon,
  HeartIcon,
  MapPinIcon,
  UsersThreeIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Badge } from '#/components/ui/Badge'
import type { Tone } from '#/components/ui/Badge'
import { Card } from '#/components/ui/Card'
import {
  FULFILLMENT_LABELS,
  formatBudget,
  requestTitle,
} from '#/lib/custom-requests'
import type {
  Occasion,
  RequestFulfillment,
  RequestStatus,
} from '#/lib/custom-requests'
import { formatOrderTime } from '#/lib/ordering-schedule'
import { cx } from '#/lib/cx'

/** Phosphor stand-ins for mobile's OCCASIONS icons. */
export const OCCASION_ICONS: Record<Occasion, Icon> = {
  christmas: GiftIcon,
  boxing_day: UsersThreeIcon,
  new_year: ConfettiIcon,
  birthday: BalloonIcon,
  wedding: HeartIcon,
  other: ForkKnifeIcon,
}

const STATUS_META: Record<RequestStatus, { label: string; tone: Tone }> = {
  open: { label: 'Open', tone: 'brand' },
  booked: { label: 'Booked', tone: 'positive' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  expired: { label: 'Date passed', tone: 'neutral' },
  closed: { label: 'Closed', tone: 'neutral' },
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const meta = STATUS_META[status]
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

/** Shown on an order that came from an accepted custom-request quote. */
export function CustomOrderBadge() {
  return <Badge tone="info">Custom order</Badge>
}

interface SummaryRequest {
  occasion: Occasion
  guests: number
  eventAt: string
  timezone: string
  city: string
  fulfillment: RequestFulfillment
  budgetMin: number | null
  budgetMax: number | null
  dishes: string
  notes: string
  status: RequestStatus
}

/** Everything a request says, for both the customer's and the cook's pages. */
export function RequestSummary({
  request,
  extra,
}: {
  request: SummaryRequest
  /** Rendered under the title, e.g. who it was sent to. */
  extra?: ReactNode
}) {
  const budget = formatBudget(request.budgetMin, request.budgetMax)
  const OccasionIcon = OCCASION_ICONS[request.occasion]
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-brand-soft text-brand">
          <OccasionIcon size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold tracking-tight text-fg">
              {requestTitle(request)}
            </h2>
            <RequestStatusBadge status={request.status} />
          </div>
          {extra ? (
            <div className="mt-0.5 text-sm text-fg-muted">{extra}</div>
          ) : null}
        </div>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Row icon={CalendarBlankIcon} label="Ready by">
          {formatOrderTime(new Date(request.eventAt), request.timezone)}
        </Row>
        <Row icon={MapPinIcon} label="City">
          {request.city} · {FULFILLMENT_LABELS[request.fulfillment]}
        </Row>
        {budget ? (
          <Row icon={WalletIcon} label="Budget">
            {budget}
          </Row>
        ) : null}
      </dl>
      <dl className="flex flex-col gap-3">
        <Row icon={ForkKnifeIcon} label="Food">
          {request.dishes}
        </Row>
        {request.notes ? (
          <Row icon={ChatTextIcon} label="Notes">
            {request.notes}
          </Row>
        ) : null}
      </dl>
    </Card>
  )
}

function Row({
  icon: RowIcon,
  label,
  children,
}: {
  icon: Icon
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-2.5">
      <RowIcon size={16} className="mt-0.5 shrink-0 text-fg-muted" />
      <div className="min-w-0">
        <dt className="text-xs text-fg-muted">{label}</dt>
        <dd className="text-sm whitespace-pre-line text-fg">{children}</dd>
      </div>
    </div>
  )
}

/** One request in a list, linking to its page. */
export function RequestListRow({
  request,
  link,
  detail,
  badge,
  unseen = false,
}: {
  request: {
    occasion: Occasion
    guests: number
    eventAt: string
    timezone: string
    city: string
    status: RequestStatus
  }
  link: LinkProps
  /** e.g. "2 quotes" or "You quoted $650.00". */
  detail?: string
  /** e.g. "For you" on a request sent straight to the cook's kitchen. */
  badge?: string
  /** A dot: the cook hasn't opened it yet. */
  unseen?: boolean
}) {
  const OccasionIcon = OCCASION_ICONS[request.occasion]
  return (
    <Link
      {...link}
      className="flex items-center gap-4 p-4 transition-colors duration-200 hover:bg-surface-hover"
    >
      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-tile bg-brand-soft text-brand">
        <OccasionIcon size={20} />
        {unseen ? (
          <span
            className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-brand ring-2 ring-surface-raised"
            aria-label="New"
          />
        ) : null}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cx(
              'truncate text-sm text-fg',
              unseen ? 'font-semibold' : 'font-medium',
            )}
          >
            {requestTitle(request)}
          </span>
          {badge ? <Badge tone="brand">{badge}</Badge> : null}
        </div>
        <p className="truncate text-[13px] text-fg-muted">
          {formatOrderTime(new Date(request.eventAt), request.timezone)} ·{' '}
          {request.city}
        </p>
        {detail ? (
          <p className="truncate text-[13px] text-fg-muted">{detail}</p>
        ) : null}
      </div>
      <RequestStatusBadge status={request.status} />
      <CaretRightIcon size={12} className="shrink-0 text-fg-subtle" />
    </Link>
  )
}
