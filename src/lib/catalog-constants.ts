// Ported verbatim from HomeCookVenture/src/lib/catalog-constants.ts. Keep in sync with mobile.
/**
 * Static catalog config — the parts that are the same for every user and never
 * come from the backend: the category taxonomy (mirrors the `categories` table),
 * the delivery areas a customer can pick from, and the search UI's buckets.
 */

export type Category = {
  slug: string
  label: string
  /** Ionicons name */
  icon: string
}

/**
 * The shared category taxonomy. Kept in sync with the `categories` table seeded
 * by the initial migration — the DB row carries `slug` + `label`, the icon is
 * client-only. Chefs pick from this list; they can't create categories.
 */
export const CATEGORIES: Category[] = [
  { slug: 'rice-grains', label: 'Rice & Grains', icon: 'restaurant' },
  { slug: 'soups-stews', label: 'Soups & Stews', icon: 'flame' },
  { slug: 'swallow', label: 'Swallow', icon: 'ellipse' },
  { slug: 'grills-suya', label: 'Grills & Suya', icon: 'bonfire' },
  { slug: 'snacks', label: 'Small Chops', icon: 'fast-food' },
  { slug: 'drinks', label: 'Drinks', icon: 'wine' },
]

export function getCategory(slug: string | undefined): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug)
}

// --- delivery areas --------------------------------------------------------

/**
 * A city customers can set as their location and chefs can deliver to. Potlly
 * launches for the Nigerian and wider African community in Canada, one entry
 * per major city.
 */
export type Area = {
  id: string
  name: string
  province: string
  provinceCode: string
  /** Extra search terms (nearby twin cities, old names) — never displayed. */
  aliases?: string[]
}

const ON = { province: 'Ontario', provinceCode: 'ON' }
const AB = { province: 'Alberta', provinceCode: 'AB' }
const BC = { province: 'British Columbia', provinceCode: 'BC' }
const MB = { province: 'Manitoba', provinceCode: 'MB' }
const NS = { province: 'Nova Scotia', provinceCode: 'NS' }
const SK = { province: 'Saskatchewan', provinceCode: 'SK' }
const QC = { province: 'Quebec', provinceCode: 'QC' }
const NB = { province: 'New Brunswick', provinceCode: 'NB' }
const NL = { province: 'Newfoundland and Labrador', provinceCode: 'NL' }

/** Cities a customer can pick from (or match by GPS reverse-geocode). */
export const AREAS: Area[] = [
  {
    id: 'toronto',
    name: 'Toronto',
    ...ON,
    aliases: ['gta', 'north york', 'scarborough', 'etobicoke'],
  },
  { id: 'mississauga', name: 'Mississauga', ...ON, aliases: ['gta', 'peel'] },
  { id: 'brampton', name: 'Brampton', ...ON, aliases: ['gta', 'peel'] },
  { id: 'markham', name: 'Markham', ...ON, aliases: ['gta', 'york'] },
  { id: 'vaughan', name: 'Vaughan', ...ON, aliases: ['gta', 'york'] },
  { id: 'ottawa', name: 'Ottawa', ...ON, aliases: ['gatineau'] },
  { id: 'hamilton', name: 'Hamilton', ...ON },
  { id: 'london', name: 'London', ...ON },
  {
    id: 'kitchener',
    name: 'Kitchener',
    ...ON,
    aliases: ['waterloo', 'kw', 'cambridge'],
  },
  { id: 'waterloo', name: 'Waterloo', ...ON, aliases: ['kitchener', 'kw'] },
  {
    id: 'cambridge',
    name: 'Cambridge',
    ...ON,
    aliases: ['kitchener', 'waterloo', 'kw'],
  },
  { id: 'guelph', name: 'Guelph', ...ON },
  { id: 'windsor', name: 'Windsor', ...ON },
  {
    id: 'oshawa',
    name: 'Oshawa',
    ...ON,
    aliases: ['durham', 'ajax', 'whitby', 'pickering'],
  },
  { id: 'barrie', name: 'Barrie', ...ON },
  { id: 'kingston', name: 'Kingston', ...ON },
  { id: 'st-catharines', name: 'St. Catharines', ...ON, aliases: ['niagara'] },
  { id: 'niagara-falls', name: 'Niagara Falls', ...ON, aliases: ['niagara'] },
  { id: 'sudbury', name: 'Sudbury', ...ON },
  { id: 'thunder-bay', name: 'Thunder Bay', ...ON },
  { id: 'calgary', name: 'Calgary', ...AB },
  { id: 'edmonton', name: 'Edmonton', ...AB },
  { id: 'red-deer', name: 'Red Deer', ...AB },
  { id: 'lethbridge', name: 'Lethbridge', ...AB },
  { id: 'winnipeg', name: 'Winnipeg', ...MB },
  { id: 'brandon', name: 'Brandon', ...MB },
  { id: 'montreal', name: 'Montréal', ...QC },
  { id: 'quebec-city', name: 'Québec City', ...QC, aliases: ['quebec'] },
  { id: 'gatineau', name: 'Gatineau', ...QC, aliases: ['ottawa'] },
  {
    id: 'vancouver',
    name: 'Vancouver',
    ...BC,
    aliases: ['burnaby', 'richmond'],
  },
  { id: 'surrey', name: 'Surrey', ...BC },
  { id: 'victoria', name: 'Victoria', ...BC },
  { id: 'kelowna', name: 'Kelowna', ...BC },
  { id: 'halifax', name: 'Halifax', ...NS },
  { id: 'saskatoon', name: 'Saskatoon', ...SK },
  { id: 'regina', name: 'Regina', ...SK },
  { id: 'moncton', name: 'Moncton', ...NB },
  { id: 'fredericton', name: 'Fredericton', ...NB },
  { id: 'saint-john', name: 'Saint John', ...NB },
  { id: 'st-johns', name: "St. John's", ...NL },
]

export const DEFAULT_AREA: Area = AREAS[0]

/** Provinces in `AREAS` order, for grouped pickers. */
export const PROVINCES: string[] = [...new Set(AREAS.map((a) => a.province))]

/** Stored and displayed form, e.g. "Toronto, ON" — this is what `kitchens.area` holds. */
export function areaLabel(area: Pick<Area, 'name' | 'provinceCode'>): string {
  return `${area.name}, ${area.provinceCode}`
}

/** Lowercase and strip accents so "Montreal" matches "Montréal". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Words people type that aren't part of any place name. */
const NOISE_WORDS = new Set(['canada', 'ca'])

/**
 * Token search: every word must appear in the city, province or an alias, so
 * "kitchener waterloo canada" finds both twin cities.
 */
export function findAreas(query: string): Area[] {
  const tokens = fold(query)
    .split(/[\s,]+/)
    .filter((t) => t && !NOISE_WORDS.has(t))
  if (!tokens.length) return AREAS
  const hits = AREAS.filter((a) => {
    const hay = fold(
      `${a.name} ${a.province} ${a.provinceCode} ${(a.aliases ?? []).join(' ')}`,
    )
    return tokens.every((t) => hay.includes(t))
  })
  // Several cities typed at once ("kitchener waterloo"): match any of them.
  if (hits.length) return hits
  return AREAS.filter((a) => {
    const hay = fold(`${a.name} ${a.province} ${a.provinceCode}`)
    return tokens.some((t) => t.length > 2 && hay.includes(t))
  })
}

/** Best-effort match of a reverse-geocoded place to a known city. */
export function matchArea(
  parts: (string | null | undefined)[],
): Area | undefined {
  const hay = fold(parts.filter(Boolean).join(' '))
  return AREAS.find((a) => hay.includes(fold(a.name)))
}

// --- search --------------------------------------------------------------

export type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'rating'

export type SearchFilters = {
  category?: string
  maxPrice?: number
  /** Minimum kitchen rating. */
  minRating?: number
  sort?: SortOption
}

/** Quick-tap terms shown on the empty search screen. */
export const POPULAR_SEARCHES = [
  'Jollof',
  'Suya',
  'Egusi',
  'Waakye',
  'Fufu',
  'Injera',
  'Pepper soup',
  'Puff puff',
]

/** Max-price buckets offered in the filter sheet. Values are cents. */
export const PRICE_BUCKETS: { label: string; value: number }[] = [
  { label: 'Under $15', value: 1500 },
  { label: 'Under $20', value: 2000 },
  { label: 'Under $30', value: 3000 },
]

/** Minimum-rating buckets offered in the filter sheet. */
export const RATING_BUCKETS: number[] = [4, 4.5, 4.8]

export const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: 'Best match', value: 'relevance' },
  { label: 'Price: low to high', value: 'price-asc' },
  { label: 'Price: high to low', value: 'price-desc' },
  { label: 'Top rated', value: 'rating' },
]

function param(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  return raw && raw.length > 0 ? raw : undefined
}

/** Read `SearchFilters` out of an Expo Router params object. */
export function parseSearchFilters(
  params: Record<string, string | string[] | undefined>,
): SearchFilters {
  const maxPrice = param(params.maxPrice)
  const minRating = param(params.minRating)
  const sort = param(params.sort) as SortOption | undefined
  return {
    category: param(params.category),
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    minRating: minRating ? Number(minRating) : undefined,
    sort: sort && sort !== 'relevance' ? sort : undefined,
  }
}

/** Number of filters the user has actively set (drives the filter-button badge). */
export function countActiveFilters(filters: SearchFilters): number {
  return [
    filters.category,
    filters.maxPrice,
    filters.minRating,
    filters.sort,
  ].filter(Boolean).length
}

// --- time ---------------------------------------------------------------

const DAY_MS = 86_400_000

/** `relativeTime` for an ISO timestamp. Empty string when it can't be parsed. */
export function relativeTimeSince(
  iso: string,
  now: number = Date.now(),
): string {
  const then = Date.parse(iso)
  if (Number.isNaN(then)) return ''
  return relativeTime(Math.floor((now - then) / DAY_MS))
}

/** "Today" / "Yesterday" / "5 days ago" / "3 wk ago" / "2 mo ago". */
export function relativeTime(daysAgo: number): string {
  if (daysAgo <= 0) return 'Today'
  if (daysAgo === 1) return 'Yesterday'
  if (daysAgo < 7) return `${daysAgo} days ago`
  if (daysAgo < 30) return `${Math.round(daysAgo / 7)} wk ago`
  if (daysAgo < 365) return `${Math.round(daysAgo / 30)} mo ago`
  return `${Math.round(daysAgo / 365)} yr ago`
}
