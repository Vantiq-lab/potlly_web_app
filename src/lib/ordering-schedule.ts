// Ported verbatim from HomeCookVenture/src/lib/ordering-schedule.ts (REGION_TIMEZONES mirrors migration 20261006164515). Keep in sync with mobile.
/**
 * When a kitchen can take an order — "order now" while it's open, or a
 * pre-order slot on a future open day.
 *
 * A kitchen's `operatingHours` are local wall-clock times in its `timezone`, so
 * everything here converts through that zone rather than the device's. The
 * server re-checks the same rules in `place_order()` (see the orders
 * migration); these helpers only decide what the customer is offered.
 */
import {   WEEKDAYS } from './operating-hours'
import type {DayKey, OperatingHours} from './operating-hours';

export const DEFAULT_TIMEZONE = 'America/Toronto'

/** The zones `kitchens.timezone` accepts (its check constraint), by province/state code. */
export const REGION_TIMEZONES: Record<string, string> = {
  NL: 'America/St_Johns',
  NS: 'America/Halifax',
  NB: 'America/Halifax',
  PE: 'America/Halifax',
  QC: 'America/Toronto',
  ON: 'America/Toronto',
  MB: 'America/Winnipeg',
  SK: 'America/Regina',
  AB: 'America/Edmonton',
  BC: 'America/Vancouver',
  YT: 'America/Whitehorse',
  NT: 'America/Yellowknife',
  NU: 'America/Iqaluit',
  AL: 'America/Chicago',
  AK: 'America/Anchorage',
  AZ: 'America/Phoenix',
  AR: 'America/Chicago',
  CA: 'America/Los_Angeles',
  CO: 'America/Denver',
  CT: 'America/New_York',
  DE: 'America/New_York',
  FL: 'America/New_York',
  GA: 'America/New_York',
  HI: 'Pacific/Honolulu',
  ID: 'America/Denver',
  IL: 'America/Chicago',
  IN: 'America/Indiana/Indianapolis',
  IA: 'America/Chicago',
  KS: 'America/Chicago',
  KY: 'America/New_York',
  LA: 'America/Chicago',
  ME: 'America/New_York',
  MD: 'America/New_York',
  MA: 'America/New_York',
  MI: 'America/Detroit',
  MN: 'America/Chicago',
  MS: 'America/Chicago',
  MO: 'America/Chicago',
  MT: 'America/Denver',
  NE: 'America/Chicago',
  NV: 'America/Los_Angeles',
  NH: 'America/New_York',
  NJ: 'America/New_York',
  NM: 'America/Denver',
  NY: 'America/New_York',
  NC: 'America/New_York',
  ND: 'America/Chicago',
  OH: 'America/New_York',
  OK: 'America/Chicago',
  OR: 'America/Los_Angeles',
  PA: 'America/New_York',
  RI: 'America/New_York',
  SC: 'America/New_York',
  SD: 'America/Chicago',
  TN: 'America/Chicago',
  TX: 'America/Chicago',
  UT: 'America/Denver',
  VT: 'America/New_York',
  VA: 'America/New_York',
  WA: 'America/Los_Angeles',
  WV: 'America/New_York',
  WI: 'America/Chicago',
  WY: 'America/Denver',
  DC: 'America/New_York',
}

const KNOWN_TIMEZONES = new Set(Object.values(REGION_TIMEZONES))

export function normalizeTimezone(raw: string): string {
  return KNOWN_TIMEZONES.has(raw) ? raw : DEFAULT_TIMEZONE
}

/** "Calgary, AB, Canada" -> "America/Edmonton". */
export function timezoneForArea(area: string): string {
  const region = area.split(',')[1]?.trim().toUpperCase() ?? ''
  return REGION_TIMEZONES[region] ?? DEFAULT_TIMEZONE
}

// --- zone arithmetic -----------------------------------------------------

type LocalParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timeZone: string) {
  let f = formatters.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    })
    formatters.set(timeZone, f)
  }
  return f
}

/** The wall-clock date + time `date` shows in `timeZone`. */
export function localParts(date: Date, timeZone: string): LocalParts {
  const parts: Record<string, number> = {}
  for (const p of formatterFor(timeZone).formatToParts(date)) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value)
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour % 24,
    minute: parts.minute,
  }
}

/** The instant at which `timeZone`'s clock reads the given wall time. */
export function zonedTime(
  local: { year: number; month: number; day: number; minutes: number },
  timeZone: string,
): Date {
  const wall = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    0,
    local.minutes,
  )
  // Two passes settle the offset, including across a DST change.
  let guess = wall
  for (let i = 0; i < 2; i++) {
    const p = localParts(new Date(guess), timeZone)
    const shown = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)
    guess += wall - shown
  }
  return new Date(guess)
}

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Day-of-week key for a calendar date (timezone-free). */
export function dayKeyOf(year: number, month: number, day: number): DayKey {
  // getUTCDay: 0 = Sunday. WEEKDAYS starts on Monday.
  const dow = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return WEEKDAYS[(dow + 6) % 7].key
}

// --- kitchen schedule ----------------------------------------------------

export type KitchenSchedule = {
  operatingHours: OperatingHours
  timezone: string
  acceptsAsap: boolean
  acceptsPreorders: boolean
  preorderMinNoticeHours: number
  preorderMaxDaysAhead: number
}

/** Is the kitchen inside today's operating hours right now? */
export function isOpenNow(kitchen: KitchenSchedule, now = new Date()): boolean {
  const p = localParts(now, kitchen.timezone)
  const hours = kitchen.operatingHours[dayKeyOf(p.year, p.month, p.day)]
  if (hours.closed) return false
  const minute = p.hour * 60 + p.minute
  return minute >= minutesOf(hours.open) && minute < minutesOf(hours.close)
}

/** Can the customer place an ASAP order this minute? */
export function canOrderNow(
  kitchen: KitchenSchedule,
  now = new Date(),
): boolean {
  return kitchen.acceptsAsap && isOpenNow(kitchen, now)
}

export type PreorderDay = {
  /** "2026-10-10" in the kitchen's zone — stable key for pickers. */
  key: string
  /** "Today" / "Tomorrow" / "Sat, Oct 10". */
  label: string
  slots: Date[]
}

const SLOT_MINUTES = 30

/**
 * Open days within the pre-order window, each with half-hour slots between
 * opening and closing time that also clear the minimum notice. Days with no
 * slot left are dropped.
 */
export function preorderDays(
  kitchen: KitchenSchedule,
  now = new Date(),
): PreorderDay[] {
  if (!kitchen.acceptsPreorders) return []

  const earliest = now.getTime() + kitchen.preorderMinNoticeHours * 3_600_000
  const today = localParts(now, kitchen.timezone)
  const days: PreorderDay[] = []

  for (let offset = 0; offset <= kitchen.preorderMaxDaysAhead; offset++) {
    // Calendar arithmetic on a UTC date avoids DST skew.
    const cal = new Date(
      Date.UTC(today.year, today.month - 1, today.day + offset),
    )
    const year = cal.getUTCFullYear()
    const month = cal.getUTCMonth() + 1
    const day = cal.getUTCDate()
    const hours = kitchen.operatingHours[dayKeyOf(year, month, day)]
    if (hours.closed) continue

    const slots: Date[] = []
    for (
      let m = minutesOf(hours.open);
      m < minutesOf(hours.close);
      m += SLOT_MINUTES
    ) {
      const at = zonedTime({ year, month, day, minutes: m }, kitchen.timezone)
      if (at.getTime() >= earliest) slots.push(at)
    }
    if (slots.length === 0) continue

    days.push({
      key: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      label: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : dayLabel(cal),
      slots,
    })
  }
  return days
}

/** The next time the kitchen can be ordered from, for "Opens Sat 9:00 AM"-style copy. */
export function nextOrderableLabel(
  kitchen: KitchenSchedule,
  now = new Date(),
): string | null {
  if (canOrderNow(kitchen, now)) return null
  const first = preorderDays(kitchen, now)[0]
  if (!first) return null
  return `${first.label}, ${formatSlotTime(first.slots[0], kitchen.timezone)}`
}

function dayLabel(utcCalendarDate: Date): string {
  return utcCalendarDate.toLocaleDateString('en-CA', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

/** "6:30 PM" in the kitchen's zone. */
export function formatSlotTime(date: Date, timeZone: string): string {
  return date.toLocaleTimeString('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** "Sat, Oct 10 · 6:30 PM" in the given zone (defaults to the device's). */
export function formatOrderTime(date: Date, timeZone?: string): string {
  const day = date.toLocaleDateString('en-CA', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  const time = date.toLocaleTimeString('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  })
  return `${day} · ${time}`
}
