import { useEffect, useState } from 'react'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { TextArea, TextField } from '../ui/Field'
import { formatTime } from '../domain'
import { cx } from '#/lib/cx'
import {
  centsFromInput,
  formatFeeRange,
  sanitizePriceInput,
} from '#/lib/format'
import { quotedMax } from '#/lib/ordering'
import type { Order } from '#/lib/ordering'

const DAY_MS = 24 * 60 * 60 * 1000

/** `YYYY-MM-DDTHH:mm` in local time, the format <input type="datetime-local"> uses. */
function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Now + 45 minutes, rounded up to the next quarter hour. */
function defaultReadyBy(): string {
  const d = new Date(Date.now() + 45 * 60 * 1000)
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0)
  return toLocalInput(d)
}

export interface AcceptResult {
  /** ISO timestamp, or null for a pre-order (it keeps its booked slot). */
  readyBy: string | null
  /** Cents; only for a delivery order with a fee range. */
  finalFee: number | null
  /** Optional note shown to the customer (orders.kitchen_note). */
  note: string | null
}

/**
 * Accept an order (rpc respond_to_order, accept = true).
 * Mirrors the server's rules so the button only enables for a valid request:
 * an ASAP order needs ready_by between now and 24 hours out, and a delivery
 * order with a fee range needs final_fee inside delivery_fee..delivery_fee_max.
 */
export function AcceptDialog({
  order,
  onClose,
  onConfirm,
}: {
  order: Order | null
  onClose: () => void
  onConfirm: (order: Order, result: AcceptResult) => void
}) {
  const [readyBy, setReadyBy] = useState('')
  const [fee, setFee] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (order) {
      setReadyBy(defaultReadyBy())
      setFee('')
      setNote('')
    }
  }, [order])

  const asap = order !== null && order.timing === 'asap'
  // quotedMax: a requested delivery order whose fee is still a range.
  const max = order ? quotedMax(order) : null
  const range = order && max !== null ? { min: order.deliveryFee, max } : null

  const readyDate = readyBy ? new Date(readyBy) : null
  const readyError =
    asap && readyDate
      ? readyDate.getTime() <= Date.now()
        ? 'Pick a time later than now'
        : readyDate.getTime() > Date.now() + DAY_MS
          ? 'Must be within the next 24 hours'
          : undefined
      : undefined

  const feeCents = centsFromInput(fee)
  const feeError =
    range && fee !== ''
      ? feeCents === undefined || feeCents < range.min || feeCents > range.max
        ? `Enter an amount between ${formatFeeRange(range.min, range.max)}`
        : undefined
      : undefined

  const canConfirm =
    (!asap || (readyDate !== null && !readyError)) &&
    (!range || (fee !== '' && !feeError))

  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title={order ? `Accept ${order.code}` : 'Accept order'}
      description={
        order
          ? `${order.customerName} will be told when to expect it. You can still cancel later.`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Not yet
          </Button>
          <Button
            disabled={!canConfirm}
            onClick={() =>
              order &&
              onConfirm(order, {
                readyBy: asap && readyDate ? readyDate.toISOString() : null,
                finalFee: range ? (feeCents ?? null) : null,
                note: note.trim() || null,
              })
            }
          >
            Accept order
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {asap ? (
          <TextField
            label="Ready by"
            type="datetime-local"
            value={readyBy}
            min={toLocalInput(new Date())}
            max={toLocalInput(new Date(Date.now() + DAY_MS))}
            onChange={(e) => setReadyBy(e.target.value)}
            error={readyError}
            hint="Within the next 24 hours."
          />
        ) : order?.scheduledFor ? (
          <p className="rounded-tile bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
            Pre-order for{' '}
            <span className="font-medium text-fg">
              {new Date(order.scheduledFor).toLocaleDateString('en-CA', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}{' '}
              at {formatTime(order.scheduledFor)}
            </span>
            . Accepting confirms that slot.
          </p>
        ) : null}
        {range ? (
          <TextField
            label="Final delivery fee"
            inputMode="decimal"
            placeholder={(range.min / 100).toFixed(2)}
            value={fee}
            onChange={(e) => setFee(sanitizePriceInput(e.target.value))}
            error={feeError}
            hint={`The customer saw ${formatFeeRange(range.min, range.max)}. Required for a fee range.`}
          />
        ) : null}
        <TextArea
          label="Note for the customer (optional)"
          rows={2}
          placeholder="e.g. I'll text when I'm outside"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </Modal>
  )
}

const DECLINE_REASONS = [
  'Fully booked today',
  'A dish is sold out',
  "Can't deliver to that address",
  'Kitchen is closing early',
]

const CANCEL_REASONS = [
  'Ran out of an ingredient',
  'Kitchen emergency',
  "Can't reach the customer",
]

/**
 * Decline (rpc respond_to_order, accept = false, note = reason; reason optional)
 * or kitchen cancel (rpc cancel_order, reason required).
 */
export function ReasonDialog({
  order,
  mode,
  onClose,
  onConfirm,
}: {
  order: Order | null
  mode: 'decline' | 'cancel'
  onClose: () => void
  onConfirm: (order: Order, reason: string) => void
}) {
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (order) setReason('')
  }, [order])

  const required = mode === 'cancel'
  const presets = mode === 'decline' ? DECLINE_REASONS : CANCEL_REASONS
  const canConfirm = !required || reason.trim().length > 0

  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title={
        order
          ? `${mode === 'decline' ? 'Decline' : 'Cancel'} ${order.code}`
          : ''
      }
      description={
        mode === 'decline'
          ? `${order?.customerName ?? 'The customer'} is told straight away. Adding a reason helps them order again.`
          : 'The customer is told straight away. Cancelling an accepted order costs challenge points.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep order
          </Button>
          <Button
            variant="danger"
            disabled={!canConfirm}
            onClick={() => order && onConfirm(order, reason.trim())}
          >
            {mode === 'decline' ? 'Decline order' : 'Cancel order'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2" aria-label="Common reasons">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={reason === p}
              onClick={() => setReason(p)}
              className={cx(
                'rounded-full border px-3 py-1.5 text-[13px] transition-colors',
                reason === p
                  ? 'border-brand bg-brand-soft text-fg'
                  : 'border-line text-fg-muted hover:border-line-strong hover:text-fg',
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <TextArea
          label={required ? 'Reason' : 'Reason (optional)'}
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
    </Modal>
  )
}
