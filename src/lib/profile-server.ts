import { createServerFn } from '@tanstack/react-start'
import { getSupabaseServerClient } from './supabase/server'
import { KITCHEN_COLUMNS, rowToKitchen } from './catalog'
import type { KitchenRow } from './catalog'
import { normalizeNotificationPrefs } from './notification-prefs'
import type { NotificationPrefs } from './notification-prefs'
import type { AccountSnapshot } from './account-status'

/**
 * Reads of the signed-in user's own account: notification toggles, the inbox
 * and the cook's account-status check. Writes are in profile-client.ts.
 */

/** `profiles.notification_prefs`, defaults filled in. Null when signed out. */
export const fetchMyNotificationPrefs = createServerFn({
  method: 'GET',
}).handler(async (): Promise<NotificationPrefs | null> => {
  const supabase = getSupabaseServerClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('notification_prefs')
    .eq('id', auth.user.id)
    .maybeSingle<{ notification_prefs: unknown }>()
  if (error) throw new Error(error.message)
  return normalizeNotificationPrefs(data?.notification_prefs)
})

export type InboxNotification = {
  id: string
  /** `service` or `promotional` for announcements; open for later kinds. */
  kind: string
  title: string
  body: string
  /** In-app path to open; null when there's nothing beyond the message. */
  url: string | null
  createdAt: string
  readAt: string | null
}

export type NotificationRow = {
  id: string
  kind: string
  title: string
  body: string
  url: string | null
  created_at: string
  read_at: string | null
}

export const NOTIFICATION_COLUMNS =
  'id, kind, title, body, url, created_at, read_at'

export function rowToNotification(row: NotificationRow): InboxNotification {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    url: row.url,
    createdAt: row.created_at,
    readAt: row.read_at,
  }
}

/** The newest 50 inbox rows (mobile's notifications-store). RLS returns only the caller's. */
export const fetchMyNotifications = createServerFn({ method: 'GET' }).handler(
  async (): Promise<InboxNotification[]> => {
    const { data, error } = await getSupabaseServerClient()
      .from('notifications')
      .select(NOTIFICATION_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(50)
    if (error) throw new Error(error.message)
    return (data as NotificationRow[]).map(rowToNotification)
  },
)

/** `operating_hours` is `{}` until the chef saves the hours page. */
function hasSavedHours(raw: unknown): boolean {
  return (
    Boolean(raw) &&
    typeof raw === 'object' &&
    Object.keys(raw as object).length > 0
  )
}

/**
 * The cook's account health check, read fresh from Supabase (mirrors mobile's
 * account-status-store). A failed menu or reviews read comes back as
 * `unavailable` so its checks show as unknown; only a failed `getUser()` is
 * fatal.
 */
export const fetchAccountSnapshot = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AccountSnapshot> => {
    const supabase = getSupabaseServerClient()
    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError) throw new Error(userError.message)
    const user = userData.user

    const profileRes = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .maybeSingle<{ role: string; full_name: string | null }>()
    if (profileRes.error) throw new Error(profileRes.error.message)

    const kitchenRes = await supabase
      .from('kitchens')
      .select(`${KITCHEN_COLUMNS}, operating_hours`)
      .eq('owner_id', user.id)
      .maybeSingle<KitchenRow & { operating_hours: unknown }>()
    let menuFailed = Boolean(kitchenRes.error)
    const kitchenRow = kitchenRes.data
    const kitchen = kitchenRow ? rowToKitchen(kitchenRow) : null

    let dishCount = 0
    let availableDishCount = 0
    let reviewCount = 0
    let unansweredReviewCount = 0
    let reviewsFailed = false

    if (kitchen) {
      const [dishes, total, unanswered] = await Promise.all([
        supabase
          .from('dishes')
          .select('available')
          .eq('kitchen_id', kitchen.id),
        supabase
          .from('kitchen_reviews')
          .select('id', { count: 'exact', head: true })
          .eq('kitchen_id', kitchen.id),
        supabase
          .from('kitchen_reviews')
          .select('id', { count: 'exact', head: true })
          .eq('kitchen_id', kitchen.id)
          .is('reply', null),
      ])
      if (dishes.error) {
        menuFailed = true
      } else {
        const rows = dishes.data as { available: boolean }[]
        dishCount = rows.length
        availableDishCount = rows.filter((d) => d.available).length
      }
      if (total.error || unanswered.error) {
        reviewsFailed = true
      } else {
        reviewCount = total.count ?? 0
        unansweredReviewCount = unanswered.count ?? 0
      }
    }

    return {
      user: {
        id: user.id,
        email: user.email ?? null,
        emailConfirmed: Boolean(user.email_confirmed_at ?? user.confirmed_at),
      },
      profile: profileRes.data
        ? { role: profileRes.data.role, fullName: profileRes.data.full_name }
        : null,
      kitchen,
      hoursSet: hasSavedHours(kitchenRow?.operating_hours),
      dishCount,
      availableDishCount,
      reviewCount,
      unansweredReviewCount,
      unavailable: { menu: menuFailed, reviews: reviewsFailed },
      checkedAt: new Date().toISOString(),
    }
  },
)
