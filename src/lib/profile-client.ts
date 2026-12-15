import { getSupabaseBrowserClient } from './supabase/client'
import { normalizeNotificationPrefs } from './notification-prefs'
import type { NotificationKey, NotificationPrefs } from './notification-prefs'

/**
 * Browser writes to the signed-in user's own account. `profiles: update own`
 * allows these; the profiles_guard_role trigger keeps `role` out of reach.
 * Callers run `router.invalidate()` afterwards so the session and loaders
 * re-read.
 */

/**
 * Save the display name on `profiles.full_name` (what the web session and the
 * server read) and on the auth user's metadata (what mobile shows), so both
 * apps agree.
 */
export async function updateMyName(userId: string, fullName: string) {
  const name = fullName.trim()
  if (!name) throw new Error('Enter your name')
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: name })
    .eq('id', userId)
  if (error) throw new Error(error.message)
  const { error: authError } = await supabase.auth.updateUser({
    data: { full_name: name },
  })
  if (authError) throw new Error(authError.message)
}

/**
 * Set one notification toggle through `set_notification_pref` (mobile's
 * profile-store setNotification) and return the saved settings. One key at a
 * time, so a save never overwrites a setting changed elsewhere, such as order
 * emails turned off from an email's unsubscribe link.
 */
export async function setNotificationPref(
  key: NotificationKey,
  enabled: boolean,
): Promise<NotificationPrefs> {
  const { data, error } = await getSupabaseBrowserClient().rpc(
    'set_notification_pref',
    { p_key: key, p_enabled: enabled },
  )
  if (error) throw new Error(error.message)
  return normalizeNotificationPrefs(data)
}

/**
 * Ask for the account to be deleted (mobile's requestAccountDeletion). It
 * records a request with a 30-day window rather than deleting now; then signs
 * out, since the session would otherwise carry on.
 */
export async function requestAccountDeletion(reason?: string) {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.rpc('request_account_deletion', {
    reason: reason?.trim() || null,
  })
  if (error) throw new Error(error.message)
  await supabase.auth.signOut()
}

// --- feedback (mobile's lib/feedback.ts, minus the Expo version lookup) ---

export type FeedbackCategory = 'bug' | 'idea' | 'complaint' | 'praise' | 'other'

export const FEEDBACK_CATEGORIES: { value: FeedbackCategory; label: string }[] =
  [
    { value: 'complaint', label: 'Complaint' },
    { value: 'bug', label: 'Something’s broken' },
    { value: 'idea', label: 'Idea' },
    { value: 'praise', label: 'Praise' },
    { value: 'other', label: 'Other' },
  ]

export const FEEDBACK_MIN_LENGTH = 5
export const FEEDBACK_MAX_LENGTH = 2000

/**
 * Send a note to the Potlly team. Write-only: `submit_feedback` works out the
 * sender (and whether they cook) server-side.
 */
export async function submitFeedback(params: {
  category: FeedbackCategory
  message: string
}) {
  const { error } = await getSupabaseBrowserClient().rpc('submit_feedback', {
    p_category: params.category,
    p_message: params.message.trim(),
    p_app_version: null,
    p_platform: 'web',
  })
  if (error) throw new Error(error.message)
}
