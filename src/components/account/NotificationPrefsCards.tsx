import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Card } from '../ui/Card'
import { Toggle } from '../ui/Field'
import type {
  NotificationKey,
  NotificationPrefs,
} from '#/lib/notification-prefs'
import { saveNotificationPrefs } from '#/lib/profile-client'

type Option = { key: NotificationKey; label: string; hint: string }

/**
 * Cards of notification switches backed by `profiles.notification_prefs`, one
 * per group, sharing one copy of the prefs (each save writes the whole
 * object). Each switch saves straight away and flips back if the save fails,
 * like mobile's profile-store `setNotification`.
 */
export function NotificationPrefsCards({
  userId,
  initial,
  groups,
}: {
  userId: string
  initial: NotificationPrefs
  groups: { title?: string; options: Option[] }[]
}) {
  const router = useRouter()
  const [prefs, setPrefs] = useState(initial)

  async function onChange(key: NotificationKey, enabled: boolean) {
    const previous = prefs
    const next = { ...prefs, [key]: enabled }
    setPrefs(next)
    try {
      await saveNotificationPrefs(userId, next)
      await router.invalidate()
    } catch (err) {
      setPrefs(previous)
      toast.error(
        err instanceof Error ? err.message : 'Could not save your settings',
      )
    }
  }

  return groups.map(({ title, options }, i) => (
    <Card key={title ?? i} className="divide-y divide-line">
      {title ? (
        <h2 className="px-5 py-3 text-xs font-semibold tracking-wide text-fg-muted uppercase">
          {title}
        </h2>
      ) : null}
      {options.map((o) => (
        <div key={o.key} className="p-5">
          <Toggle
            label={o.label}
            description={o.hint}
            checked={prefs[o.key]}
            onChange={(v) => void onChange(o.key, v)}
          />
        </div>
      ))}
    </Card>
  ))
}
