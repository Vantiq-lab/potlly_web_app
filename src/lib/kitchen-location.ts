// Ported from HomeCookVenture/src/lib/kitchen-location.ts minus kitchenLocationFromGeocode
// (device GPS is mobile-only). Keep in sync with mobile.
export type KitchenCountry = 'CA' | 'US'

export const KITCHEN_COUNTRIES: readonly {
  value: KitchenCountry
  label: string
}[] = [
  { value: 'CA', label: 'Canada' },
  { value: 'US', label: 'United States' },
]

const COUNTRY_LABELS: Record<KitchenCountry, string> = {
  CA: 'Canada',
  US: 'United States',
}

const CANADIAN_REGIONS: Record<string, string> = {
  alberta: 'AB',
  'british columbia': 'BC',
  manitoba: 'MB',
  'new brunswick': 'NB',
  'newfoundland and labrador': 'NL',
  'nova scotia': 'NS',
  ontario: 'ON',
  'prince edward island': 'PE',
  quebec: 'QC',
  saskatchewan: 'SK',
  'northwest territories': 'NT',
  nunavut: 'NU',
  yukon: 'YT',
}

const US_REGIONS: Record<string, string> = {
  alabama: 'AL',
  alaska: 'AK',
  arizona: 'AZ',
  arkansas: 'AR',
  california: 'CA',
  colorado: 'CO',
  connecticut: 'CT',
  delaware: 'DE',
  florida: 'FL',
  georgia: 'GA',
  hawaii: 'HI',
  idaho: 'ID',
  illinois: 'IL',
  indiana: 'IN',
  iowa: 'IA',
  kansas: 'KS',
  kentucky: 'KY',
  louisiana: 'LA',
  maine: 'ME',
  maryland: 'MD',
  massachusetts: 'MA',
  michigan: 'MI',
  minnesota: 'MN',
  mississippi: 'MS',
  missouri: 'MO',
  montana: 'MT',
  nebraska: 'NE',
  nevada: 'NV',
  'new hampshire': 'NH',
  'new jersey': 'NJ',
  'new mexico': 'NM',
  'new york': 'NY',
  'north carolina': 'NC',
  'north dakota': 'ND',
  ohio: 'OH',
  oklahoma: 'OK',
  oregon: 'OR',
  pennsylvania: 'PA',
  'rhode island': 'RI',
  'south carolina': 'SC',
  'south dakota': 'SD',
  tennessee: 'TN',
  texas: 'TX',
  utah: 'UT',
  vermont: 'VT',
  virginia: 'VA',
  washington: 'WA',
  'west virginia': 'WV',
  wisconsin: 'WI',
  wyoming: 'WY',
  'district of columbia': 'DC',
  'washington dc': 'DC',
  'washington d.c.': 'DC',
}

const REGION_CODES: Record<KitchenCountry, Record<string, string>> = {
  CA: CANADIAN_REGIONS,
  US: US_REGIONS,
}

const CODE_SETS: Record<KitchenCountry, Set<string>> = {
  CA: new Set(Object.values(CANADIAN_REGIONS)),
  US: new Set(Object.values(US_REGIONS)),
}

function clean(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

export function regionCode(
  region: string,
  country: KitchenCountry,
): string | undefined {
  const value = clean(region)
  const upper = value.toUpperCase().replace(/\./g, '')
  if (CODE_SETS[country].has(upper)) return upper
  return REGION_CODES[country][value.toLowerCase().replace(/\./g, '')]
}

export function parseKitchenArea(area: string): {
  country: KitchenCountry
  locality: string
} {
  const parts = area.split(',').map(clean).filter(Boolean)
  const countryPart = parts[parts.length - 1]?.toLowerCase().replace(/\./g, '')
  let country: KitchenCountry

  if (
    countryPart === 'us' ||
    countryPart === 'usa' ||
    countryPart === 'united states'
  ) {
    country = 'US'
    parts.pop()
  } else if (
    countryPart === 'canada' ||
    (countryPart === 'ca' && parts.length > 2)
  ) {
    country = 'CA'
    parts.pop()
  } else {
    const possibleRegion = parts[1] ?? ''
    country =
      regionCode(possibleRegion, 'US') && !regionCode(possibleRegion, 'CA')
        ? 'US'
        : 'CA'
  }

  return { country, locality: parts.join(', ') }
}

export function normalizeKitchenLocality(
  input: string,
  country: KitchenCountry,
): { label: string; region?: string } {
  const parts = input.split(',').map(clean).filter(Boolean)
  const city = parts[0] ?? ''
  const region = regionCode(parts[1] ?? '', country)
  return { label: region ? `${city}, ${region}` : clean(input), region }
}

export function formatKitchenArea(
  locality: string,
  country: KitchenCountry,
): string {
  const normalized = normalizeKitchenLocality(locality, country).label
  return normalized ? `${normalized}, ${COUNTRY_LABELS[country]}` : ''
}
