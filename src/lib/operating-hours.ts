// Ported verbatim from HomeCookVenture/src/lib/operating-hours.ts. Keep in sync with mobile.
/**
 * A kitchen's weekly operating hours — the days and times it takes orders.
 *
 * Stored on `kitchens.operating_hours` as a JSON object keyed by weekday, each
 * `{ open, close, closed }` with `open` / `close` as 24h `"HH:MM"` strings.
 * `normalizeOperatingHours` coerces whatever comes back from the column (or an
 * empty `{}` for a kitchen that hasn't set them) into a complete week.
 */

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export type DayHours = {
  /** 24h "HH:MM". */
  open: string
  /** 24h "HH:MM". */
  close: string
  /** Kitchen is closed all day. */
  closed: boolean
}

export type OperatingHours = Record<DayKey, DayHours>

export const WEEKDAYS: { key: DayKey; label: string; short: string }[] = [
  { key: 'mon', label: 'Monday', short: 'Mon' },
  { key: 'tue', label: 'Tuesday', short: 'Tue' },
  { key: 'wed', label: 'Wednesday', short: 'Wed' },
  { key: 'thu', label: 'Thursday', short: 'Thu' },
  { key: 'fri', label: 'Friday', short: 'Fri' },
  { key: 'sat', label: 'Saturday', short: 'Sat' },
  { key: 'sun', label: 'Sunday', short: 'Sun' },
]

const DAY_KEYS = WEEKDAYS.map((d) => d.key)

export const DEFAULT_DAY_HOURS: DayHours = {
  open: '09:00',
  close: '18:00',
  closed: false,
}

/** A reasonable starting week — open Mon–Sat 9–6, closed Sunday. */
export const DEFAULT_OPERATING_HOURS: OperatingHours = DAY_KEYS.reduce(
  (acc, key) => {
    acc[key] = { ...DEFAULT_DAY_HOURS, closed: key === 'sun' }
    return acc
  },
  {} as OperatingHours,
)

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

function coerceTime(value: unknown, fallback: string): string {
  return typeof value === 'string' && TIME_RE.test(value) ? value : fallback
}

function coerceDay(raw: unknown): DayHours {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_DAY_HOURS }
  const value = raw as Record<string, unknown>
  return {
    open: coerceTime(value.open, DEFAULT_DAY_HOURS.open),
    close: coerceTime(value.close, DEFAULT_DAY_HOURS.close),
    closed: value.closed === true,
  }
}

/** Turn the raw jsonb value (possibly `{}` / `null` / partial) into a full week. */
export function normalizeOperatingHours(raw: unknown): OperatingHours {
  const value =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const hasAny = DAY_KEYS.some((key) => key in value)
  return DAY_KEYS.reduce((acc, key) => {
    acc[key] = hasAny
      ? coerceDay(value[key])
      : { ...DEFAULT_OPERATING_HOURS[key] }
    return acc
  }, {} as OperatingHours)
}

/** Step a `"HH:MM"` value by whole minutes, clamped to `00:00`–`23:30`. */
export function shiftTime(hhmm: string, deltaMinutes: number): string {
  const [h, m] = hhmm.split(':').map(Number)
  const clamped = Math.max(0, Math.min(23 * 60 + 30, h * 60 + m + deltaMinutes))
  const nh = Math.floor(clamped / 60)
  const nm = clamped % 60
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`
}

/** `"09:00"` -> `"9:00 AM"`. */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const period = h < 12 ? 'AM' : 'PM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')} ${period}`
}

/** `"Closed"` or `"9:00 AM – 6:00 PM"`. */
export function describeDay(day: DayHours): string {
  if (day.closed) return 'Closed'
  return `${formatTime(day.open)} – ${formatTime(day.close)}`
}

/** `close` must be after `open` on every open day. */
export function isValidOperatingHours(hours: OperatingHours): boolean {
  return DAY_KEYS.every((key) => {
    const day = hours[key]
    return day.closed || day.open < day.close
  })
}

/**
 * One-line summary, collapsing runs of identical days:
 * `"Mon–Fri 9:00 AM – 6:00 PM · Sat 10:00 AM – 4:00 PM · Sun closed"`.
 */
export function summarizeOperatingHours(hours: OperatingHours): string {
  const groups: { start: number; end: number; text: string }[] = []
  WEEKDAYS.forEach((weekday, index) => {
    const text = describeDay(hours[weekday.key])
    const last = groups[groups.length - 1]
    if (last && last.text === text) last.end = index
    else groups.push({ start: index, end: index, text })
  })

  return groups
    .map((group) => {
      const label =
        group.start === group.end
          ? WEEKDAYS[group.start].short
          : `${WEEKDAYS[group.start].short}–${WEEKDAYS[group.end].short}`
      return group.text === 'Closed'
        ? `${label} closed`
        : `${label} ${group.text}`
    })
    .join(' · ')
}
