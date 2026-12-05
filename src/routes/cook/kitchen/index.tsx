import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { parsePhoneNumberFromString } from 'libphonenumber-js'
import { Card } from '#/components/ui/Card'
import { ChoiceGroup, TextArea, TextField } from '#/components/ui/Field'
import {
  SaveBar,
  useKitchenSave,
  useMyKitchen,
} from '#/components/cook/KitchenForm'
import {
  KITCHEN_COUNTRIES,
  formatKitchenArea,
  normalizeKitchenLocality,
  parseKitchenArea,
} from '#/lib/kitchen-location'
import type { KitchenCountry } from '#/lib/kitchen-location'
import { timezoneForArea } from '#/lib/ordering-schedule'
import { updateKitchen } from '#/lib/kitchen-client'
import type { Kitchen } from '#/lib/catalog'

export const Route = createFileRoute('/cook/kitchen/')({
  component: KitchenProfile,
})

function KitchenProfile() {
  const kitchen = useMyKitchen()
  if (!kitchen) return null
  return <ProfileForm key={kitchen.id} kitchen={kitchen} />
}

/** "" (empty is allowed) or a valid E.164 number, else undefined. Same as mobile. */
function normalizePhone(
  input: string,
  country: KitchenCountry,
): string | undefined {
  if (input.trim().length === 0) return ''
  const parsed = parsePhoneNumberFromString(input, country)
  return parsed?.isValid() ? parsed.number : undefined
}

/**
 * Mirrors mobile cook/kitchen/edit.tsx: kitchens can be in Canada or the US.
 * kitchens.area is saved as "City, REGION, Country", and kitchens.timezone is
 * derived from the region (timezoneForArea) whenever the location changes.
 */
function ProfileForm({ kitchen }: { kitchen: Kitchen }) {
  const initialLocation = parseKitchenArea(kitchen.area)
  const [name, setName] = useState(kitchen.name)
  const [tagline, setTagline] = useState(kitchen.tagline)
  const [about, setAbout] = useState(kitchen.about)
  const [country, setCountry] = useState<KitchenCountry>(
    initialLocation.country,
  )
  const [locality, setLocality] = useState(initialLocation.locality)
  const [locationChanged, setLocationChanged] = useState(false)
  const [phone, setPhone] = useState(() => {
    const parsed = kitchen.phoneE164
      ? parsePhoneNumberFromString(kitchen.phoneE164, initialLocation.country)
      : undefined
    return parsed?.formatNational() ?? kitchen.phoneE164
  })
  const { saving, error, save } = useKitchenSave()

  const normalized = normalizeKitchenLocality(locality, country)
  const area = locationChanged
    ? formatKitchenArea(normalized.label, country)
    : kitchen.area
  const locationInvalid = locality.trim().length > 0 && !normalized.region
  const locationMissing = locality.trim().length === 0
  const normalizedPhone = normalizePhone(phone, country)
  const phoneInvalid = normalizedPhone === undefined
  const nameMissing = name.trim().length === 0
  const canSave =
    !nameMissing && !locationMissing && !locationInvalid && !phoneInvalid
  const example = country === 'CA' ? 'Toronto, ON' : 'Atlanta, GA'

  function onSave() {
    if (!canSave) return
    void save(
      () =>
        updateKitchen(kitchen.id, {
          name,
          tagline,
          about,
          area,
          ...(locationChanged ? { timezone: timezoneForArea(area) } : {}),
          phoneE164: normalizedPhone,
        }),
      'Profile saved',
    )
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <p className="text-sm text-fg-muted">
        Your kitchen's name, story and contact details. This is what customers
        see on your public page.
      </p>
      <TextField
        label="Kitchen name"
        placeholder="Mama Nkechi's Kitchen"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={nameMissing ? 'A name is required' : undefined}
      />
      <TextField
        label="Tagline"
        placeholder="Eastern Nigerian home cooking, generous portions"
        value={tagline}
        onChange={(e) => setTagline(e.target.value)}
        hint="One line under your name on your kitchen page."
      />
      <TextArea
        label="About"
        placeholder="Who cooks, how long you've been cooking, what makes your food special"
        value={about}
        onChange={(e) => setAbout(e.target.value)}
      />
      <ChoiceGroup
        label="Country"
        value={country}
        onChange={(next) => {
          setCountry(next)
          setLocationChanged(true)
        }}
        options={KITCHEN_COUNTRIES.map((c) => ({
          value: c.value,
          label: c.label,
        }))}
      />
      <TextField
        label={country === 'CA' ? 'City and province' : 'City and state'}
        placeholder={example}
        value={locality}
        maxLength={120}
        onChange={(e) => {
          setLocality(e.target.value)
          setLocationChanged(true)
        }}
        error={
          locationInvalid
            ? `Include a valid ${country === 'CA' ? 'province' : 'state'}, e.g. ${example}`
            : locationMissing
              ? 'Add the city your kitchen is in'
              : undefined
        }
        hint={
          area ? (
            <>
              Shown as <span className="font-medium text-fg">{area}</span>.
              Order times use{' '}
              {(locationChanged
                ? timezoneForArea(area)
                : kitchen.timezone
              ).replace('_', ' ')}
              .
            </>
          ) : undefined
        }
      />
      <TextField
        label="Kitchen phone"
        type="tel"
        placeholder={country === 'CA' ? '(416) 555-0187' : '(404) 555-0187'}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={phoneInvalid ? 'Check this phone number' : undefined}
        hint="Shared with customers once you accept their order."
      />
      <SaveBar
        saving={saving}
        error={error}
        disabled={!canSave}
        onSave={onSave}
      />
    </Card>
  )
}
