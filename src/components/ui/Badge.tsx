import type { ReactNode } from 'react'
import { cx } from '#/lib/cx'

export type Tone =
  'positive' | 'warning' | 'negative' | 'info' | 'brand' | 'neutral'

const tones: Record<Tone, string> = {
  positive: 'bg-positive-soft text-positive',
  warning: 'bg-warning-soft text-warning',
  negative: 'bg-negative-soft text-negative',
  info: 'bg-info-soft text-info',
  brand: 'bg-brand-soft text-brand',
  neutral: 'bg-surface-hover text-fg-muted',
}

/** Small status chip, e.g. "Paid", "Overdue". */
export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center rounded-md px-2 text-xs font-medium whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Count pill next to a column or nav title. */
export function CountPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line px-1.5 text-[11px] font-semibold text-fg-muted tabular-nums">
      {children}
    </span>
  )
}
