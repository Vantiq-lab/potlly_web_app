import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { getSupabaseBrowserClient } from './supabase/client'
import { joinChannel } from './realtime'
import {
  ORDER_MESSAGE_COLUMNS,
  rowToOrderMessage,
  unreadCount,
} from './order-messages'
import type {
  MessageRole,
  OrderMessage,
  OrderMessageRow,
} from './order-messages'

/**
 * Order message threads in the browser, keyed by order id, plus when the
 * signed-in user last read each one (`order_thread_reads`). Mirrors mobile's
 * order-messages-store: `loadRecent` + `watch` keep the last two weeks live for
 * unread badges (scoped to the customer's orders or the kitchen's), opening a
 * thread `load`s all of it, and sending is optimistic. Clients only SELECT
 * these tables; every write is an RPC whose error message is written for users.
 */

export type MessageScope =
  { kind: 'customer'; userId: string } | { kind: 'kitchen'; kitchenId: string }

interface State {
  byOrder: Record<string, OrderMessage[]>
  /** ISO time the signed-in user last read each thread. */
  readAt: Record<string, string>
}

const EMPTY_STATE: State = { byOrder: {}, readAt: {} }
const EMPTY: OrderMessage[] = []

let state: State = EMPTY_STATE
const listeners = new Set<() => void>()

function setState(update: (s: State) => State) {
  state = update(state)
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const RECENT_DAYS = 14

/** Insert or replace by id, oldest first. */
function upsertMessage(
  list: OrderMessage[] | undefined,
  message: OrderMessage,
): OrderMessage[] {
  const rest = (list ?? []).filter((m) => m.id !== message.id)
  return [...rest, message].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  )
}

function scopeColumn(
  scope: MessageScope,
): ['customer_id' | 'kitchen_id', string] {
  return scope.kind === 'customer'
    ? ['customer_id', scope.userId]
    : ['kitchen_id', scope.kitchenId]
}

async function loadRecent(scope: MessageScope) {
  const supabase = getSupabaseBrowserClient()
  const [column, value] = scopeColumn(scope)
  const since = new Date(Date.now() - RECENT_DAYS * 86_400_000).toISOString()
  const [messages, reads] = await Promise.all([
    supabase
      .from('order_messages')
      .select(ORDER_MESSAGE_COLUMNS)
      .eq(column, value)
      .gte('created_at', since)
      .order('created_at', { ascending: true })
      .limit(1000),
    supabase.from('order_thread_reads').select('order_id, read_at'),
  ])
  if (messages.error) throw new Error(messages.error.message)

  setState((s) => {
    const byOrder = { ...s.byOrder }
    for (const row of messages.data as unknown as OrderMessageRow[]) {
      byOrder[row.order_id] = upsertMessage(
        byOrder[row.order_id],
        rowToOrderMessage(row),
      )
    }
    const readAt = { ...s.readAt }
    for (const row of (reads.data ?? []) as {
      order_id: string
      read_at: string
    }[]) {
      // Never move a local "just read" stamp backwards.
      const local = readAt[row.order_id]
      if (!local || Date.parse(local) < Date.parse(row.read_at)) {
        readAt[row.order_id] = row.read_at
      }
    }
    return { byOrder, readAt }
  })
}

async function loadThread(orderId: string) {
  const { data, error } = await getSupabaseBrowserClient()
    .from('order_messages')
    .select(ORDER_MESSAGE_COLUMNS)
    .eq('order_id', orderId)
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message)
  const loaded = (data as unknown as OrderMessageRow[]).map(rowToOrderMessage)
  // Keep anything still in flight from this tab.
  const pending = (state.byOrder[orderId] ?? []).filter((m) => m.pending)
  setState((s) => ({
    ...s,
    byOrder: { ...s.byOrder, [orderId]: [...loaded, ...pending] },
  }))
}

let localId = 0

async function sendMessage(
  orderId: string,
  body: string,
  senderRole: MessageRole,
) {
  const text = body.trim()
  if (!text) return
  const temp: OrderMessage = {
    id: `local-${++localId}`,
    orderId,
    senderRole,
    kind: 'text',
    body: text,
    delayReadyBy: null,
    delayMinutes: null,
    createdAt: new Date().toISOString(),
    pending: true,
  }
  setState((s) => ({
    ...s,
    byOrder: {
      ...s.byOrder,
      [orderId]: upsertMessage(s.byOrder[orderId], temp),
    },
  }))

  const drop = (list: OrderMessage[] | undefined) =>
    (list ?? []).filter((m) => m.id !== temp.id)
  const { data, error } = await getSupabaseBrowserClient().rpc(
    'send_order_message',
    { p_order_id: orderId, p_body: text },
  )
  if (error) {
    setState((s) => ({
      ...s,
      byOrder: { ...s.byOrder, [orderId]: drop(s.byOrder[orderId]) },
    }))
    throw new Error(error.message)
  }

  // Realtime may have delivered the real row already; upsert dedupes by id.
  const saved = rowToOrderMessage(data as OrderMessageRow)
  setState((s) => ({
    byOrder: {
      ...s.byOrder,
      [orderId]: upsertMessage(drop(s.byOrder[orderId]), saved),
    },
    readAt: { ...s.readAt, [orderId]: new Date().toISOString() },
  }))
}

async function markRead(orderId: string) {
  setState((s) => ({
    ...s,
    readAt: { ...s.readAt, [orderId]: new Date().toISOString() },
  }))
  const { error } = await getSupabaseBrowserClient().rpc(
    'mark_order_thread_read',
    { p_order_id: orderId },
  )
  if (error) console.warn('mark_order_thread_read failed', error.message)
}

function watch(scope: MessageScope) {
  const [column, value] = scopeColumn(scope)
  return joinChannel(`order_messages:${scope.kind}:${value}`, (channel) =>
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'order_messages',
        filter: `${column}=eq.${value}`,
      },
      (payload) => {
        const row = payload.new as OrderMessageRow | undefined
        if (!row?.id || !row.order_id) return
        const incoming = rowToOrderMessage(row)
        setState((s) => {
          // Our own message arriving before its RPC returns: replace the
          // optimistic copy rather than showing it twice.
          const list = s.byOrder[row.order_id] ?? []
          const temp = list.find(
            (m) =>
              m.pending &&
              m.senderRole === incoming.senderRole &&
              m.body === incoming.body,
          )
          const base = temp ? list.filter((m) => m !== temp) : list
          return {
            ...s,
            byOrder: {
              ...s.byOrder,
              [row.order_id]: upsertMessage(base, incoming),
            },
          }
        })
      },
    ),
  )
}

let lastScopeKey: string | null = null

/**
 * Keep recent threads live for unread badges while an area is mounted. Pass
 * null until the scope is known. Realtime doesn't replay what arrived while the
 * tab was hidden, so it reloads when the tab becomes visible again.
 */
export function useOrderMessagesLive(scope: MessageScope | null) {
  const kind = scope?.kind
  const id = scope
    ? scope.kind === 'customer'
      ? scope.userId
      : scope.kitchenId
    : null

  useEffect(() => {
    if (!kind || !id) return
    const current: MessageScope =
      kind === 'customer'
        ? { kind, userId: id }
        : { kind: 'kitchen', kitchenId: id }
    // A different signed-in user or kitchen starts from nothing.
    const key = `${kind}:${id}`
    if (lastScopeKey !== key) {
      lastScopeKey = key
      setState(() => EMPTY_STATE)
    }
    const reload = () => loadRecent(current).catch(() => {})
    void reload()
    const stop = watch(current)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void reload()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [kind, id])
}

function useMessageState(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY_STATE,
  )
}

/** One order's thread: messages oldest first, unread count, and the write actions. */
export function useOrderThread(orderId: string | undefined, role: MessageRole) {
  const { byOrder, readAt } = useMessageState()
  const messages = (orderId ? byOrder[orderId] : undefined) ?? EMPTY
  const read = orderId ? readAt[orderId] : undefined
  const unread = useMemo(
    () => unreadCount(messages, read, role),
    [messages, read, role],
  )
  return {
    messages,
    unread,
    lastMessage:
      messages.length > 0 ? messages[messages.length - 1] : undefined,
    load: () => (orderId ? loadThread(orderId) : Promise.resolve()),
    send: (body: string) =>
      orderId ? sendMessage(orderId, body, role) : Promise.resolve(),
    markRead: () => {
      if (orderId) void markRead(orderId)
    },
  }
}

/** Unread message counts per order id, for list rows. */
export function useUnreadByOrder(role: MessageRole): Record<string, number> {
  const { byOrder, readAt } = useMessageState()
  return useMemo(() => {
    const out: Record<string, number> = {}
    for (const [orderId, messages] of Object.entries(byOrder)) {
      const n = unreadCount(messages, readAt[orderId], role)
      if (n > 0) out[orderId] = n
    }
    return out
  }, [byOrder, readAt, role])
}

/**
 * Flag a message from the other side for admin review (mobile's long-press
 * report). `content_reports` is insert-only, so nothing reads it back; the
 * snapshot keeps the text in case the thread changes before review.
 */
export async function reportOrderMessage(params: {
  messageId: string
  kitchenId: string | null
  body: string
}) {
  const supabase = getSupabaseBrowserClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Sign in to report content')
  const { error } = await supabase.from('content_reports').insert({
    reporter_id: auth.user.id,
    target_type: 'order_message',
    target_id: params.messageId,
    kitchen_id: params.kitchenId,
    details: null,
    content_snapshot: { body: params.body },
  })
  if (error) throw new Error(error.message)
}
