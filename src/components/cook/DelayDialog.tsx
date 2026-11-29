import { useState } from 'react'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { TextArea } from '../ui/Field'
import { formatTime } from '../domain'
import { cx } from '#/lib/cx'
import { DELAY_MINUTES, MAX_DELAYS } from '#/lib/order-messages'
import type { Order } from '#/lib/ordering'

function durationLabel(minutes: number) {
  return minutes < 60
    ? `${minutes} min`
    : `${minutes / 60 === 1 ? '1 hr' : `${minutes / 60} hrs`}`
}

/** "Running late": rpc delay_order. The customer gets a message and a push. */
export function DelayDialog({
  order,
  onClose,
  onConfirm,
}: {
  order: Order
  onClose: () => void
  onConfirm: (order: Order, minutes: number, note: string) => void
}) {
  const [minutes, setMinutes] = useState(15)
  const [note, setNote] = useState('')
  // Mirrors delay_order: counts from the current ready time, or from now if that has passed.
  const [openedAt] = useState(() => Date.now())
  const base = Math.max(order.readyBy ? Date.parse(order.readyBy) : 0, openedAt)
  const until = new Date(base + minutes * 60_000)

  return (
    <Modal
      open
      onClose={onClose}
      title="Running late?"
      description={`${order.customerName.split(' ')[0]} gets a message and a notification. You can do this ${MAX_DELAYS} times per order.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Back
          </Button>
          <Button onClick={() => onConfirm(order, minutes, note)}>
            Tell the customer
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-fg">How much longer?</p>
          <div className="flex flex-wrap gap-2">
            {DELAY_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={minutes === Number(m)}
                onClick={() => setMinutes(Number(m))}
                className={cx(
                  'h-8 rounded-full border px-3 text-[13px] font-medium transition-colors',
                  minutes === Number(m)
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-line text-fg-muted hover:border-line-strong hover:text-fg',
                )}
              >
                +{durationLabel(Number(m))}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm text-fg-muted">
          New ready time:{' '}
          <strong className="text-fg">{formatTime(until.toISOString())}</strong>
          . Your Kitchen Challenge points still count from the time you first
          promised.
        </p>
        <TextArea
          label="Note (optional)"
          rows={2}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="The oven ran slow, sorry!"
        />
      </div>
    </Modal>
  )
}
