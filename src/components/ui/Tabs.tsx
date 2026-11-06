import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { cx } from '#/lib/cx'

const tabClass =
  'inline-flex h-10 shrink-0 items-center gap-2 rounded-control px-3.5 text-sm font-medium text-fg-muted transition-colors duration-200 hover:text-fg'
const activeClass = 'bg-surface-hover text-fg'

export interface LinkTab {
  to: string
  label: string
  icon?: ReactNode
  /** Match only the exact path (for index tabs). */
  exact?: boolean
  params?: Record<string, string>
}

/** Route-driven tabs (design: "Summary / Budget Board / Transactions / Goals"). */
export function LinkTabs({ tabs, label }: { tabs: LinkTab[]; label: string }) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <div className="flex items-center gap-1">
        {tabs.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            params={t.params as never}
            activeOptions={{ exact: t.exact ?? false }}
            className={tabClass}
            activeProps={{ className: activeClass, 'aria-current': 'page' }}
          >
            {t.icon}
            {t.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}

/** State-driven tabs for switching views inside one page. */
export function SegmentTabs<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: Array<{ value: T; label: string; icon?: ReactNode; count?: number }>
  onChange: (next: T) => void
  label: string
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="-mx-1 flex items-center gap-1 overflow-x-auto px-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(tabClass, value === o.value && activeClass)}
        >
          {o.icon}
          {o.label}
          {o.count !== undefined ? (
            <span className="text-xs text-fg-subtle tabular-nums">
              {o.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  )
}
