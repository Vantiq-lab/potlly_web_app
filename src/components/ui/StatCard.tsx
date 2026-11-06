import type { ReactNode } from 'react'
import { ArrowDownIcon, ArrowUpIcon } from '@phosphor-icons/react'
import { Card, CardHeader } from './Card'
import { cx } from '#/lib/cx'

/**
 * Headline metric card (design: "Balance overview" / "Monthly income" / "Spending").
 * `visual` is the chart or meter rendered under the value.
 */
export function StatCard({
  icon,
  label,
  value,
  caption,
  delta,
  action,
  visual,
}: {
  icon: ReactNode
  label: string
  value: string
  caption?: ReactNode
  /** Percent change; sign picks the colour and arrow. */
  delta?: number
  action?: ReactNode
  visual?: ReactNode
}) {
  return (
    <Card className="flex flex-col gap-5 p-5">
      <CardHeader
        icon={icon}
        title={label}
        action={
          action ??
          (delta !== undefined ? <DeltaChip value={delta} /> : undefined)
        }
      />
      <div>
        <p className="font-display text-[34px] leading-none font-semibold tracking-tight text-fg tabular-nums">
          {value}
        </p>
        {caption ? (
          <p className="mt-2 text-sm text-fg-muted">{caption}</p>
        ) : null}
      </div>
      {visual ? <div className="mt-auto">{visual}</div> : null}
    </Card>
  )
}

export function DeltaChip({ value }: { value: number }) {
  const up = value >= 0
  const Arrow = up ? ArrowUpIcon : ArrowDownIcon
  return (
    <span
      className={cx(
        'inline-flex h-7 items-center gap-1 rounded-control border border-line px-2 text-[13px] font-semibold tabular-nums',
        up ? 'text-positive' : 'text-negative',
      )}
    >
      <Arrow size={12} weight="bold" />
      {Math.abs(value).toFixed(1)}%
    </span>
  )
}

/** Thin vertical-bar sparkline (design: monthly income). Values are relative heights. */
export function BarSpark({
  values,
  highlightFrom,
  label,
}: {
  values: number[]
  /** Bars at or after this index render in the brand colour. */
  highlightFrom?: number
  label: string
}) {
  const max = Math.max(...values, 1)
  return (
    <div
      role="img"
      aria-label={label}
      className="flex h-14 items-end gap-0.75"
    >
      {values.map((v, i) => (
        <span
          key={i}
          className={cx(
            'w-0.75 flex-1 rounded-full',
            highlightFrom !== undefined && i >= highlightFrom
              ? 'bg-brand'
              : 'bg-line-strong',
          )}
          style={{ height: `${Math.max(8, (v / max) * 100)}%` }}
        />
      ))}
    </div>
  )
}

/** Circular progress ring with the percentage in the centre. */
export function Ring({
  value,
  label,
  size = 88,
  stroke = 8,
  tone = 'brand',
}: {
  /** 0 to 1 */
  value: number
  label: string
  size?: number
  stroke?: number
  tone?: 'brand' | 'positive' | 'warning' | 'info'
}) {
  const pct = Math.min(1, Math.max(0, value))
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  const color = {
    brand: 'text-brand',
    positive: 'text-positive',
    warning: 'text-warning',
    info: 'text-info',
  }[tone]
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 100)}
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-surface-hover"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          className={cx(
            'stroke-current transition-[stroke-dashoffset] duration-700 ease-out-soft',
            color,
          )}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-lg font-semibold text-fg tabular-nums">
        {Math.round(pct * 100)}%
      </span>
    </div>
  )
}

/** Horizontal meter (design: "61% of income spent"). */
export function Meter({
  value,
  tone = 'brand',
  label,
  size = 'lg',
}: {
  /** 0 to 1 */
  value: number
  tone?: 'brand' | 'positive' | 'warning' | 'info'
  label: string
  size?: 'sm' | 'lg'
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  const fill = {
    brand: 'bg-brand',
    positive: 'bg-positive',
    warning: 'bg-warning',
    info: 'bg-info',
  }[tone]
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cx(
        'w-full overflow-hidden rounded-full bg-surface-hover',
        size === 'lg' ? 'h-5 p-0.75' : 'h-1.5',
      )}
    >
      <div
        className={cx('h-full rounded-full', fill)}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
