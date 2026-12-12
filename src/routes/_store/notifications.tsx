import { useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { BellIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { relativeTimeSince } from '#/lib/catalog-constants'
import { cx } from '#/lib/cx'
import {
  NOTIFICATIONS_READ_EVENT,
  markNotificationsRead,
  useNotificationsLive,
} from '#/lib/notifications-client'
import { fetchMyNotifications } from '#/lib/profile-server'
import type { InboxNotification } from '#/lib/profile-server'
import { requireSession } from '#/lib/session'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/_store/notifications')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: () => fetchMyNotifications(),
  head: () => ({ meta: [{ title: 'Notifications | Potlly' }] }),
  component: Inbox,
})

/**
 * The in-app inbox (mobile's notifications screen): announcements from
 * Potlly, live over Realtime. Opening one marks it read and follows its link.
 */
function Inbox() {
  const loaded = Route.useLoaderData()
  const session = useSession()
  const router = useRouter()
  // Read marks show straight away; a failed mark stays unread on the next load.
  const [readIds, setReadIds] = useState<Set<string> | 'all'>(new Set())
  const items = loaded.map((n) =>
    !n.readAt && (readIds === 'all' || readIds.has(n.id))
      ? { ...n, readAt: new Date().toISOString() }
      : n,
  )
  const hasUnread = items.some((n) => !n.readAt)

  useNotificationsLive('inbox', session?.userId ?? null, () => {
    void router.invalidate()
  })

  async function markRead(ids?: string[]) {
    setReadIds((prev) =>
      !ids || prev === 'all' ? 'all' : new Set([...prev, ...ids]),
    )
    try {
      await markNotificationsRead(ids)
      window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT))
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not update notifications',
      )
    }
  }

  function open(item: InboxNotification) {
    if (!item.readAt) void markRead([item.id])
    const url = item.url
    if (!url || url === '/notifications') return
    if (/^https?:\/\//.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer')
    } else if (url.startsWith('/')) {
      void router.navigate({ to: url })
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Notifications"
        description="News and updates from Potlly. Updates about your orders are on each order."
        actions={
          hasUnread ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void markRead()}
            >
              Mark all as read
            </Button>
          ) : null
        }
      />
      {items.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center">
          <BellIcon size={28} className="text-fg-subtle" />
          <p className="text-sm text-fg-muted">
            No notifications yet. News and updates from Potlly will show up
            here.
          </p>
        </Card>
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => open(n)}
              aria-label={`${n.readAt ? '' : 'Unread. '}${n.title}`}
              className={cx(
                'flex w-full gap-3 p-4 text-left transition-colors hover:bg-surface-hover',
                !n.readAt && 'bg-brand-soft/40',
              )}
            >
              <span
                aria-hidden
                className={cx(
                  'mt-1.5 size-2 shrink-0 rounded-full',
                  n.readAt ? 'bg-transparent' : 'bg-brand',
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span
                    className={cx(
                      'text-sm text-fg',
                      !n.readAt && 'font-semibold',
                    )}
                  >
                    {n.title}
                  </span>
                  <span className="shrink-0 text-xs text-fg-subtle">
                    {relativeTimeSince(n.createdAt)}
                  </span>
                </span>
                <span className="mt-0.5 block text-sm whitespace-pre-line text-fg-muted">
                  {n.body}
                </span>
              </span>
            </button>
          ))}
        </Card>
      )}
    </div>
  )
}
