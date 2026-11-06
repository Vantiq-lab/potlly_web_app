// Ported verbatim from HomeCookVenture/src/lib/format.ts. Keep in sync with mobile.
/**
 * Money is Canadian dollars, stored as integer **cents** everywhere (dish
 * `price`, kitchen `delivery_fee`, search `maxPrice`).
 */

/** Cents → display string, e.g. 1850 → "$18.50", 250000 → "$2,500.00". */
export function formatPrice(cents: number): string {
  const safe = Math.max(0, Math.round(cents))
  const dollars = Math.floor(safe / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const rest = (safe % 100).toString().padStart(2, '0')
  return `$${dollars}.${rest}`
}

/**
 * Keeps a price text input to digits with at most one "." and two decimals,
 * e.g. "18.505" → "18.50", "$4.9" → "4.9".
 */
export function sanitizePriceInput(input: string): string {
  const cleaned = input.replace(/[^0-9.]/g, '')
  const [whole, ...fraction] = cleaned.split('.')
  return fraction.length === 0
    ? whole
    : `${whole}.${fraction.join('').slice(0, 2)}`
}

/** Dollar text from a price input → cents, e.g. "18.5" → 1850. `undefined` if not a number. */
export function centsFromInput(input: string): number | undefined {
  const trimmed = input.trim()
  if (!/^\d*\.?\d*$/.test(trimmed) || !/\d/.test(trimmed)) return undefined
  return Math.round(Number(trimmed) * 100)
}

/** Cents → editable dollar text, e.g. 1850 → "18.50", 1800 → "18". */
export function priceInputFromCents(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)
}

/**
 * A delivery fee for display. With a range ("$5.00 – $9.00") the low end is
 * what the order is priced at and the kitchen confirms the final amount.
 */
export function formatFeeRange(min: number, max?: number | null): string {
  if (max != null && max > min)
    return `${min === 0 ? 'Free' : formatPrice(min)} – ${formatPrice(max)}`
  return min === 0 ? 'Free' : formatPrice(min)
}
