import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { ChoiceGroup, TextArea, TextField } from '#/components/ui/Field'
import {
  KITCHEN_COUNTRIES,
  formatKitchenArea,
  normalizeKitchenLocality,
  parseKitchenArea,
} from '#/lib/kitchen-location'
import type { KitchenCountry } from '#/lib/kitchen-location'
import { timezoneForArea } from '#/lib/ordering-schedule'
import { myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/kitchen/')({
  component: KitchenProfile,
})

/**
 * Mirrors mobile cook/kitchen/edit.tsx: kitchens can be in Canada or the US.
 * kitchens.area is saved as "City, REGION, Country", and kitchens.timezone is derived
 * from the region (timezoneForArea) whenever the location changes. Money, phone parsing
 * and payment copy stay Canadian until the US market is decided.
 * TODO(data): update kitchens (name, tagline, area, timezone, phone).
 */
function KitchenProfile() {
  const initial = parseKitchenArea(myKitchen.area)
  const [country, setCountry] = useState<KitchenCountry>(initial.country)
  const [locality, setLocality] = useState(initial.locality)

  const normalized = normalizeKitchenLocality(locality, country)
  const area = normalized.region
    ? formatKitchenArea(normalized.label, country)
    : ''
  const invalid = locality.trim().length > 0 && !normalized.region
  const example = country === 'CA' ? 'Toronto, ON' : 'Atlanta, GA'

  return (
    <Card className="flex flex-col gap-4 p-5">
      <TextField label="Kitchen name" defaultValue={myKitchen.name} />
      <TextArea
        label="About your kitchen"
        defaultValue={myKitchen.tagline}
        hint="A line or two about your cooking. This shows at the top of your kitchen page."
      />
      <ChoiceGroup
        label="Country"
        value={country}
        onChange={setCountry}
        options={KITCHEN_COUNTRIES.map((c) => ({
          value: c.value,
          label: c.label,
        }))}
      />
      <TextField
        label={country === 'CA' ? 'City and province' : 'City and state'}
        placeholder={example}
        value={locality}
        onChange={(e) => setLocality(e.target.value)}
        error={
          invalid
            ? `Include a valid ${country === 'CA' ? 'province' : 'state'}, e.g. ${example}`
            : undefined
        }
        hint={
          area ? (
            <>
              Shown as <span className="font-medium text-fg">{area}</span>.
              Order times use {timezoneForArea(area).replace('_', ' ')}.
            </>
          ) : undefined
        }
      />
      <TextField
        label="Kitchen phone"
        type="tel"
        defaultValue="(416) 555-0187"
        hint="Shared with customers once you accept their order."
      />
    </Card>
  )
}
