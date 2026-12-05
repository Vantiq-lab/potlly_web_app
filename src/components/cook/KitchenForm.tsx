import { useState } from 'react'
import { getRouteApi, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Button } from '#/components/ui/Button'
import { FormError } from '#/components/ui/FormError'
import type { Kitchen } from '#/lib/catalog'

const cookRoute = getRouteApi('/cook')

/**
 * The signed-in chef's kitchen from the `/cook` layout loader. The
 * `/cook/kitchen` layout only renders its tabs when this is set.
 */
export function useMyKitchen(): Kitchen | null {
  return cookRoute.useLoaderData().kitchen
}

/**
 * Save state for one kitchen settings tab. `save` runs the write, toasts the
 * outcome and re-runs loaders so every tab and the sidebar read the saved row.
 * Errors stay inline (FormError), as written by the server.
 */
export function useKitchenSave() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(write: () => Promise<void>, success: string) {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await write()
      toast.success(success)
      await router.invalidate()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  return { saving, error, setError, save }
}

/** Form error plus the tab's Save button, at the bottom of each tab. */
export function SaveBar({
  saving,
  error,
  disabled,
  onSave,
  label = 'Save changes',
}: {
  saving: boolean
  error: string | null
  disabled?: boolean
  onSave: () => void
  label?: string
}) {
  return (
    <div className="flex flex-col gap-3">
      <FormError message={error} />
      <Button
        className="self-start"
        disabled={disabled || saving}
        onClick={onSave}
      >
        {saving ? 'Saving...' : label}
      </Button>
    </div>
  )
}
