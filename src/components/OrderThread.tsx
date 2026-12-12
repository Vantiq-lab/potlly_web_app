import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  ChatCircleIcon,
  ClockIcon,
  FlagIcon,
  PaperPlaneRightIcon,
} from '@phosphor-icons/react'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { Modal } from './ui/Modal'
import { formatTime } from './domain'
import { cx } from '#/lib/cx'
import { relativeTimeSince } from '#/lib/catalog-constants'
import {
  MAX_MESSAGE_LENGTH,
  QUICK_REPLIES,
  canMessage,
} from '#/lib/order-messages'
import type { MessageRole, OrderMessage } from '#/lib/order-messages'
import { reportOrderMessage, useOrderThread } from '#/lib/order-messages-client'
import type { Order } from '#/lib/ordering'

/**
 * The message thread on one order, for either side (mobile's OrderChat and
 * MessageCard in one card). Open while the order is in progress and for 24 h
 * after it ends, then read-only. Hidden when it's closed and empty.
 */
export function OrderThread({
  order,
  role,
}: {
  order: Order
  role: MessageRole
}) {
  const { messages, unread, load, send, markRead } = useOrderThread(
    order.id,
    role,
  )
  const [loaded, setLoaded] = useState(false)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [reporting, setReporting] = useState<OrderMessage | null>(null)
  const [reportBusy, setReportBusy] = useState(false)
  const open = canMessage(order)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    load()
      .catch(() => toast.error("Couldn't load the conversation"))
      .finally(() => setLoaded(true))
    // Load once per order; `load` is a fresh closure each render.
  }, [order.id])

  // The thread stays read while it's on screen, including new arrivals.
  const newest = messages.length > 0 ? messages[messages.length - 1].id : null
  useEffect(() => {
    if (loaded) markRead()
  }, [order.id, newest, loaded])

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [newest])

  // A customer can't message a kitchen that has left Potlly.
  const reachable = role === 'kitchen' || Boolean(order.kitchenId)
  if (!reachable || (loaded && !open && messages.length === 0)) return null

  const other =
    role === 'customer' ? order.kitchenName : order.customerName.split(' ')[0]

  async function submit(text: string) {
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    setDraft('')
    try {
      await send(body)
    } catch (err) {
      setDraft(body)
      toast.error(err instanceof Error ? err.message : 'Could not send that.')
    } finally {
      setSending(false)
    }
  }

  async function report(message: OrderMessage) {
    setReportBusy(true)
    try {
      await reportOrderMessage({
        messageId: message.id,
        kitchenId: order.kitchenId,
        body: message.body,
      })
      setReporting(null)
      toast.success('Reported. Thanks for letting us know')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not report that.')
    } finally {
      setReportBusy(false)
    }
  }

  return (
    <Card className="flex flex-col p-5 print:hidden">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-fg">
        <ChatCircleIcon size={18} className="text-brand" />
        Messages with {other}
        {unread > 0 ? (
          <span className="rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-semibold text-on-brand tabular-nums">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </h2>

      <div
        ref={listRef}
        className="mt-3 flex max-h-96 min-h-24 flex-col gap-2 overflow-y-auto pr-1"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <p className="my-auto text-center text-sm text-fg-muted">
            {role === 'customer'
              ? `Messages go straight to ${order.kitchenName}. Use them for anything about this order.`
              : `Messages go straight to ${order.customerName}. Use them for anything about this order.`}
          </p>
        ) : (
          messages.map((m) => (
            <MessageRow
              key={m.id}
              message={m}
              mine={m.senderRole === role}
              onReport={() => setReporting(m)}
            />
          ))
        )}
      </div>

      {open ? (
        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_REPLIES[role].map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => void submit(reply)}
                className="h-8 rounded-full border border-line px-3 text-[13px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
              >
                {reply}
              </button>
            ))}
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void submit(draft)
            }}
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void submit(draft)
                }
              }}
              rows={1}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Write a message"
              aria-label="Message"
              className="max-h-28 min-h-10 flex-1 resize-none rounded-control border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Send message"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand transition-colors hover:bg-brand-strong disabled:bg-surface-hover disabled:text-fg-subtle"
            >
              <PaperPlaneRightIcon size={17} weight="fill" />
            </button>
          </form>
        </div>
      ) : (
        <p className="mt-3 border-t border-line pt-3 text-sm text-fg-muted">
          This conversation is closed. Messages stay open for 24 hours after an
          order ends.
        </p>
      )}

      <Modal
        open={reporting !== null}
        onClose={() => setReporting(null)}
        title="Report this message?"
        description="We'll take a look and act if it breaks our guidelines. They won't know you reported it."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReporting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={reportBusy}
              onClick={() => {
                if (reporting) void report(reporting)
              }}
            >
              {reportBusy ? 'Reporting...' : 'Report'}
            </Button>
          </>
        }
      >
        {reporting ? (
          <p className="rounded-tile bg-surface-hover px-3.5 py-2 text-sm whitespace-pre-wrap text-fg">
            {reporting.body}
          </p>
        ) : null}
      </Modal>
    </Card>
  )
}

function MessageRow({
  message,
  mine,
  onReport,
}: {
  message: OrderMessage
  mine: boolean
  /** Only the other side's sent text messages can be reported, as on mobile. */
  onReport: () => void
}) {
  if (message.kind === 'delay') {
    return (
      <div className="rounded-tile bg-warning-soft px-4 py-3 text-sm">
        <p className="flex items-center gap-1.5 font-semibold text-fg">
          <ClockIcon size={15} />
          {message.delayReadyBy
            ? `Running late. Now ready by ${formatTime(message.delayReadyBy)}`
            : 'Running late'}
        </p>
        {message.body ? <p className="mt-1 text-fg">{message.body}</p> : null}
        <p className="mt-1 text-xs text-fg-muted">
          {relativeTimeSince(message.createdAt)}
        </p>
      </div>
    )
  }
  return (
    <div
      className={cx(
        'flex max-w-[82%] flex-col gap-0.5',
        mine ? 'items-end self-end' : 'items-start self-start',
      )}
    >
      <p
        className={cx(
          'rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap',
          mine
            ? 'rounded-br-sm bg-brand text-on-brand'
            : 'rounded-bl-sm bg-surface-hover text-fg',
          message.pending && 'opacity-60',
        )}
      >
        {message.body}
      </p>
      <span className="flex items-center gap-2 text-[11px] text-fg-muted">
        {message.pending ? 'Sending...' : relativeTimeSince(message.createdAt)}
        {!mine && !message.pending ? (
          <button
            type="button"
            onClick={onReport}
            aria-label="Report this message"
            className="inline-flex items-center gap-1 rounded text-fg-subtle transition-colors hover:text-negative focus-visible:text-negative"
          >
            <FlagIcon size={11} />
            Report
          </button>
        ) : null}
      </span>
    </div>
  )
}
