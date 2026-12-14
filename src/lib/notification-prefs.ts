/**
 * Notification toggles, stored on `profiles.notification_prefs` (jsonb).
 * Chefs see every option; customers only `productNews`
 * (`CUSTOMER_NOTIFICATION_OPTIONS`).
 *
 * Four are enforced so far: `newOrders` and `customRequests` (push, via the
 * `notify-order` Edge Function), `emailOrders` (the order and custom-request
 * emails `notify-order` sends; the emails' unsubscribe link turns it off
 * through `unsubscribe_order_emails`) and `productNews`, the opt-in for
 * promotional admin announcements (checked in
 * `admin_private.notification_recipients`). The rest persist the
 * chef's intent until their delivery lands. `normalizeNotificationPrefs` fills
 * missing keys from `DEFAULT_NOTIFICATION_PREFS`, so an empty `{}` is a valid
 * value.
 *
 * Saves go through `set_notification_pref`, one key at a time; its list of
 * accepted keys mirrors `NotificationKey` — change both together.
 */

export type NotificationKey =
  | 'newOrders'
  | 'customRequests'
  | 'emailOrders'
  | 'reviews'
  | 'menuTips'
  | 'weeklySummary'
  | 'productNews'

export type NotificationPrefs = Record<NotificationKey, boolean>

export type NotificationGroup = 'Orders & reviews' | 'Summaries' | 'From Potlly'

export const NOTIFICATION_OPTIONS: {
  key: NotificationKey
  label: string
  hint: string
  group: NotificationGroup
}[] = [
  {
    key: 'newOrders',
    label: 'New orders',
    hint: 'When a customer sends you an order, or cancels one',
    group: 'Orders & reviews',
  },
  {
    key: 'customRequests',
    label: 'Custom requests',
    hint: 'When a customer near you asks for a custom order, like food for a gathering',
    group: 'Orders & reviews',
  },
  {
    key: 'emailOrders',
    label: 'Order emails',
    hint: 'An email for new orders, cancellations, custom requests and bookings',
    group: 'Orders & reviews',
  },
  {
    key: 'reviews',
    label: 'New reviews',
    hint: 'When someone leaves a review for your kitchen',
    group: 'Orders & reviews',
  },
  {
    key: 'menuTips',
    label: 'Menu tips',
    hint: 'Occasional suggestions to improve your menu',
    group: 'Summaries',
  },
  {
    key: 'weeklySummary',
    label: 'Weekly summary',
    hint: 'Your reach and response numbers, every Monday',
    group: 'Summaries',
  },
  {
    key: 'productNews',
    label: 'News and offers',
    hint: 'New features, tips and offers from Potlly',
    group: 'From Potlly',
  },
]

/** What a customer can switch. Order emails start on; news starts off. */
export const CUSTOMER_NOTIFICATION_OPTIONS: {
  key: NotificationKey
  label: string
  hint: string
}[] = [
  {
    key: 'emailOrders',
    label: 'Order emails',
    hint: 'A receipt when you order, and an email when it’s accepted, declined or cancelled, or a cook quotes on your request',
  },
  {
    key: 'productNews',
    label: 'News and offers',
    hint: 'New kitchens, features and offers from Potlly',
  },
]

export const NOTIFICATION_GROUPS: NotificationGroup[] = [
  'Orders & reviews',
  'Summaries',
  'From Potlly',
]

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  newOrders: true,
  customRequests: true,
  emailOrders: true,
  reviews: true,
  menuTips: true,
  weeklySummary: true,
  productNews: false,
}

const KEYS = Object.keys(DEFAULT_NOTIFICATION_PREFS) as NotificationKey[]

export function normalizeNotificationPrefs(raw: unknown): NotificationPrefs {
  const value =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  // `newOrders` was `orderContacts` in the WhatsApp hand-off days; carry it over.
  const migrated =
    'newOrders' in value ? value : { ...value, newOrders: value.orderContacts }
  return KEYS.reduce((acc, key) => {
    acc[key] =
      typeof migrated[key] === 'boolean'
        ? (migrated[key] as boolean)
        : DEFAULT_NOTIFICATION_PREFS[key]
    return acc
  }, {} as NotificationPrefs)
}
