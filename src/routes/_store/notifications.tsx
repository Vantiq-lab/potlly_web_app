import { createFileRoute } from '@tanstack/react-router'
import {
  CheckCircleIcon,
  ConfettiIcon,
  ReceiptIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { cx } from '#/lib/cx'
import { requireSession } from '#/lib/session'

export const Route = createFileRoute('/_store/notifications')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: Inbox,
})

const ITEMS = [
  {
    id: 'n1',
    icon: CheckCircleIcon,
    title: "Mama Adaeze's Kitchen accepted your order",
    body: 'Ready by 6:00 PM. e-Transfer details are on your order page.',
    at: '15 min ago',
    unread: true,
  },
  {
    id: 'n2',
    icon: ReceiptIcon,
    title: 'Order request sent to Lagos Pot',
    body: "We'll let you know when they reply.",
    at: '40 min ago',
    unread: true,
  },
  {
    id: 'n3',
    icon: ConfettiIcon,
    title: 'New kitchens in Toronto',
    body: 'Three local kitchens joined this week. Take a look.',
    at: 'Nov 3',
    unread: false,
  },
]

// TODO(data): R notifications; W rpc mark_notifications_read.
function Inbox() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Notifications"
        actions={
          <Button variant="secondary" size="sm">
            Mark all as read
          </Button>
        }
      />
      <Card className="divide-y divide-line">
        {ITEMS.map(({ id, icon: Icon, title, body, at, unread }) => (
          <div
            key={id}
            className={cx('flex gap-3 p-4', unread && 'bg-brand-soft/40')}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-hover text-fg-muted">
              <Icon size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className={cx('text-sm text-fg', unread && 'font-semibold')}>
                {title}
              </p>
              <p className="mt-0.5 text-sm text-fg-muted">{body}</p>
              <p className="mt-1 text-xs text-fg-subtle">{at}</p>
            </div>
          </div>
        ))}
      </Card>
    </div>
  )
}
