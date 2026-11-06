import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { XIcon } from '@phosphor-icons/react'
import { IconButton } from './Button'

/** Native <dialog> wrapper: focus trapping and Escape come from the browser. */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface-raised p-0 text-fg shadow-2xl backdrop:bg-black/55"
    >
      <div className="flex items-start gap-3 p-5 pb-0">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-sm text-fg-muted">{description}</p>
          ) : null}
        </div>
        <IconButton label="Close" onClick={onClose}>
          <XIcon size={16} />
        </IconButton>
      </div>
      <div className="p-5">{children}</div>
      {footer ? (
        <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
          {footer}
        </div>
      ) : null}
    </dialog>
  )
}
