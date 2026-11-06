// Ported verbatim from HomeCookVenture/src/lib/reach-analytics.ts (AsyncStorage and supabase point at web shims). Keep in sync with mobile.
import AsyncStorage from './web/async-storage'

import { supabase } from './web/supabase'

const SEEN_STORAGE_KEY = 'potlly.reach.seen.v1'
const QUEUE_STORAGE_KEY = 'potlly.reach.queue.v1'
const MAX_SEEN_KEYS = 500
const MAX_QUEUED_EVENTS = 200
const MAX_BATCH_SIZE = 50
const FLUSH_THRESHOLD = 10
const FLUSH_DELAY_MS = 15_000

type ReachEventKind = 'profile' | 'dish'

type ReachEvent = {
  kind: ReachEventKind
  target_id: string
  /** UTC calendar date, matching Postgres current_date closely. */
  day: string
}

export type ReachMetric = {
  current: number
  previous: number
}

export type PopularDish = {
  id: string
  name: string
  views: number
}

export type ReachActivity = {
  id: string
  kind: 'profile' | 'dish'
  /** UTC calendar date returned by the daily counter. */
  day: string
  views: number
  dishId?: string
  dishName?: string
}

export type ReachDashboard = {
  windowDays: number
  profileViews: ReachMetric
  dishViews: ReachMetric
  popularDishes: PopularDish[]
  recentReach: ReachActivity[]
}

type ReachDashboardRow = {
  window_days?: unknown
  profile_views?: { current?: unknown; previous?: unknown }
  dish_views?: { current?: unknown; previous?: unknown }
  popular_dishes?: unknown
  recent_reach?: unknown
}

let storageTail: Promise<unknown> = Promise.resolve()
let flushTimer: ReturnType<typeof setTimeout> | null = null

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const next = storageTail.then(task, task)
  storageTail = next.then(
    () => undefined,
    () => undefined,
  )
  return next
}

function utcDay(offsetDays = 0): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

function isReachEvent(value: unknown): value is ReachEvent {
  if (!value || typeof value !== 'object') return false
  const event = value as Partial<ReachEvent>
  return (
    (event.kind === 'profile' || event.kind === 'dish') &&
    typeof event.target_id === 'string' &&
    event.target_id.length > 0 &&
    typeof event.day === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(event.day)
  )
}

function parseStringArray(raw: string | null): string[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

function parseEventArray(raw: string | null): ReachEvent[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? value.filter(isReachEvent) : []
  } catch {
    return []
  }
}

function eventKey(event: ReachEvent): string {
  return `${event.day}:${event.kind}:${event.target_id}`
}

function recentEvent(event: ReachEvent): boolean {
  return event.day === utcDay() || event.day === utcDay(-1)
}

function scheduleFlush(delay = FLUSH_DELAY_MS): void {
  if (flushTimer) {
    if (delay > 0) return
    clearTimeout(flushTimer)
  }
  flushTimer = setTimeout(() => {
    flushTimer = null
    void flushReachEvents()
  }, delay)
}

function recordReachEvent(kind: ReachEventKind, targetId: string): void {
  if (!targetId) return

  void serialize(async () => {
    const event: ReachEvent = { kind, target_id: targetId, day: utcDay() }
    const [seenEntry, queueEntry] = await AsyncStorage.multiGet([
      SEEN_STORAGE_KEY,
      QUEUE_STORAGE_KEY,
    ])
    const recentDays = new Set([utcDay(), utcDay(-1)])
    const seen = parseStringArray(seenEntry[1]).filter((key) =>
      recentDays.has(key.slice(0, 10)),
    )
    const queue = parseEventArray(queueEntry[1]).filter(recentEvent)
    const key = eventKey(event)

    if (!seen.includes(key)) {
      seen.push(key)
      queue.push(event)
      await AsyncStorage.multiSet([
        [SEEN_STORAGE_KEY, JSON.stringify(seen.slice(-MAX_SEEN_KEYS))],
        [QUEUE_STORAGE_KEY, JSON.stringify(queue.slice(-MAX_QUEUED_EVENTS))],
      ])
    }

    if (queue.length >= FLUSH_THRESHOLD) {
      scheduleFlush(0)
    } else if (queue.length > 0) {
      scheduleFlush()
    }
  })
}

/** Count at most one profile view per installation, kitchen, and UTC day. */
export function recordKitchenReachView(kitchenId: string): void {
  recordReachEvent('profile', kitchenId)
}

/** Count at most one dish view per installation, dish, and UTC day. */
export function recordDishReachView(dishId: string): void {
  recordReachEvent('dish', dishId)
}

/**
 * Flush a persisted batch. Failed requests remain queued and are retried on a
 * later view or app launch; reach tracking never blocks customer navigation.
 */
export function flushReachEvents(): Promise<void> {
  return serialize(async () => {
    const raw = await AsyncStorage.getItem(QUEUE_STORAGE_KEY)
    const queue = parseEventArray(raw).filter(recentEvent)
    const batch = queue.slice(0, MAX_BATCH_SIZE)

    if (batch.length === 0) {
      if (raw) await AsyncStorage.removeItem(QUEUE_STORAGE_KEY)
      return
    }

    const { error } = await supabase.rpc('record_reach_batch', {
      reach_events: batch,
    })
    if (error) {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue))
      if (__DEV__)
        console.warn('Could not flush reach analytics', error.message)
      return
    }

    const remaining = queue.slice(batch.length)
    if (remaining.length > 0) {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(remaining))
      scheduleFlush(0)
    } else {
      await AsyncStorage.removeItem(QUEUE_STORAGE_KEY)
    }
  })
}

function count(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0
}

function metric(value: ReachDashboardRow['profile_views']): ReachMetric {
  return {
    current: count(value?.current),
    previous: count(value?.previous),
  }
}

function reachActivity(value: unknown): ReachActivity[] {
  if (!value || typeof value !== 'object') return []
  const activity = value as Record<string, unknown>
  const kind = activity.kind

  if (
    typeof activity.id !== 'string' ||
    (kind !== 'profile' && kind !== 'dish') ||
    typeof activity.day !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(activity.day)
  ) {
    return []
  }

  if (
    kind === 'dish' &&
    (typeof activity.dish_id !== 'string' ||
      typeof activity.dish_name !== 'string')
  ) {
    return []
  }

  return [
    {
      id: activity.id,
      kind,
      day: activity.day,
      views: count(activity.views),
      dishId:
        typeof activity.dish_id === 'string' ? activity.dish_id : undefined,
      dishName:
        typeof activity.dish_name === 'string' ? activity.dish_name : undefined,
    },
  ]
}

export async function fetchReachDashboard(
  windowDays = 7,
): Promise<ReachDashboard> {
  const { data, error } = await supabase.rpc('get_my_reach_dashboard', {
    window_days: windowDays,
  })
  if (error) throw error

  const row = (data ?? {}) as ReachDashboardRow
  const dishes = Array.isArray(row.popular_dishes) ? row.popular_dishes : []
  const recentReach = Array.isArray(row.recent_reach) ? row.recent_reach : []

  return {
    windowDays: count(row.window_days) || windowDays,
    profileViews: metric(row.profile_views),
    dishViews: metric(row.dish_views),
    popularDishes: dishes.flatMap((value): PopularDish[] => {
      if (!value || typeof value !== 'object') return []
      const dish = value as Record<string, unknown>
      if (typeof dish.id !== 'string' || typeof dish.name !== 'string')
        return []
      return [{ id: dish.id, name: dish.name, views: count(dish.views) }]
    }),
    recentReach: recentReach.flatMap(reachActivity),
  }
}
