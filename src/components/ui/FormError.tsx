import { WarningCircleIcon } from '@phosphor-icons/react'

/** Inline form-level error. Server messages are shown as-is (they're written for users). */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-tile bg-negative-soft px-3.5 py-2.5 text-sm text-fg"
    >
      <WarningCircleIcon size={16} className="mt-0.5 shrink-0 text-negative" />
      {message}
    </p>
  )
}
