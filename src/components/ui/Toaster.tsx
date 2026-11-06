import { Toaster as Sonner } from 'sonner'
import {
  CheckCircleIcon,
  CircleNotchIcon,
  InfoIcon,
  WarningCircleIcon,
  WarningIcon,
} from '@phosphor-icons/react'

/**
 * App-wide toasts. Unstyled sonner skinned with our tokens, so light/dark follow
 * the CSS variables. Fire them with `toast` from 'sonner'.
 * Forms keep their inline FormError for validation and server errors; toasts are
 * for the outcome of an action (saved, sent, moved, signed out) and for errors
 * from buttons and dialogs that have no form to show them in.
 */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      gap={8}
      icons={{
        success: (
          <CheckCircleIcon size={18} weight="fill" className="text-positive" />
        ),
        error: (
          <WarningCircleIcon
            size={18}
            weight="fill"
            className="text-negative"
          />
        ),
        warning: (
          <WarningIcon size={18} weight="fill" className="text-warning" />
        ),
        info: <InfoIcon size={18} weight="fill" className="text-info" />,
        loading: (
          <CircleNotchIcon size={18} className="animate-spin text-fg-muted" />
        ),
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'group flex w-full items-start gap-3 rounded-tile border border-line bg-surface-raised px-4 py-3 text-sm text-fg shadow-lg',
          icon: 'mt-px flex shrink-0',
          content: 'flex min-w-0 flex-1 flex-col gap-0.5',
          title: 'font-medium',
          description: 'text-fg-muted',
          actionButton:
            'ml-auto shrink-0 rounded-control bg-brand px-2.5 py-1 text-[13px] font-semibold text-on-brand',
          cancelButton:
            'shrink-0 rounded-control px-2.5 py-1 text-[13px] font-medium text-fg-muted hover:text-fg',
        },
      }}
    />
  )
}
