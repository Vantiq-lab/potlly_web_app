import { Link } from '@tanstack/react-router'
import { BellIcon } from '@phosphor-icons/react'
import { cx } from '#/lib/cx'
import { useUnreadNotifications } from '#/lib/notifications-client'

/** Header link to the inbox, with a dot while anything is unread (kept live). */
export function NotificationsBell({
  userId,
  className,
  iconSize = 19,
}: {
  userId: string
  className?: string
  iconSize?: number
}) {
  const unread = useUnreadNotifications(userId)
  const label =
    unread && unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'
  return (
    <Link
      to="/notifications"
      aria-label={label}
      title={label}
      className={cx(
        'relative flex items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg',
        className,
      )}
    >
      <BellIcon size={iconSize} />
      {unread && unread > 0 ? (
        <span
          aria-hidden
          className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand"
        />
      ) : null}
    </Link>
  )
}
