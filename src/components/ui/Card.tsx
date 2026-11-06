import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '#/lib/cx'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        'rounded-card border border-line bg-surface-raised shadow-card',
        className,
      )}
      {...rest}
    />
  )
}

/** Card title row: icon + title on the left, an action (menu, link) on the right. */
export function CardHeader({
  icon,
  title,
  action,
  className,
}: {
  icon?: ReactNode
  title: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      {icon}
      <h3 className="min-w-0 flex-1 truncate text-[15px] font-medium text-fg">
        {title}
      </h3>
      {action}
    </div>
  )
}

/** A titled section of a page: heading, optional description and actions, then content. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cx('flex flex-col gap-4', className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold tracking-tight text-fg">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-sm text-fg-muted">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex items-center gap-2">{actions}</div>
        ) : null}
      </div>
      {children}
    </section>
  )
}
