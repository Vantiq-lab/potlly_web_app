import { useEffect, useRef, useState } from 'react'
import { getSupabaseBrowserClient } from './supabase/client'
import { joinChannel } from './realtime'

/**
 * The in-app inbox (`public.notifications`): admin announcements land here
 * whether or not push is on. Reads go through `fetchMyNotifications`
 * (profile-server.ts); marking read is the `mark_notifications_read` RPC.
 * Mirrors mobile's notifications-store.
 */

/** Mark the given ids read, or everything when omitted. */
export async function markNotificationsRead(ids?: string[]) {
  const { error } = await getSupabaseBrowserClient().rpc(
    'mark_notifications_read',
    { ids: ids ?? null },
  )
  if (error) throw new Error(error.message)
}

/**
 * Call `onChange` whenever a notification for this user is added or updated
 * (Realtime filtered by `user_id`). Each caller passes its own key, because a
 * shared joinChannel key wires only the first caller's handler.
 */
export function useNotificationsLive(
  key: string,
  userId: string | null,
  onChange: () => void,
) {
  const handler = useRef(onChange)
  handler.current = onChange
  useEffect(() => {
    if (!userId) return
    return joinChannel(`notifications:${key}:${userId}`, (channel) =>
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => handler.current(),
      ),
    )
  }, [key, userId])
}

/**
 * The unread count for the header bell, read in the browser and kept live.
 * Null until loaded (and when signed out), so the dot never flashes.
 */
export function useUnreadNotifications(userId: string | null): number | null {
  const [count, setCount] = useState<number | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!userId) {
      setCount(null)
      return
    }
    let live = true
    void getSupabaseBrowserClient()
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .is('read_at', null)
      .then(({ count: n, error }) => {
        if (live && !error) setCount(n ?? 0)
      })
    return () => {
      live = false
    }
  }, [userId, version])

  useNotificationsLive('badge', userId, () => setVersion((v) => v + 1))

  // The inbox page marks things read; re-count when it says so.
  useEffect(() => {
    const onRead = () => setVersion((v) => v + 1)
    window.addEventListener(NOTIFICATIONS_READ_EVENT, onRead)
    return () => window.removeEventListener(NOTIFICATIONS_READ_EVENT, onRead)
  }, [])

  return count
}

/** Fired on window after the inbox marks notifications read. */
export const NOTIFICATIONS_READ_EVENT = 'potlly:notifications-read'
