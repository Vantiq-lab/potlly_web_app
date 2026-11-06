import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { CaretDownIcon, CheckIcon, MapPinIcon } from '@phosphor-icons/react'
import { Modal } from '../ui/Modal'
import { cx } from '#/lib/cx'
import { saveAreaCookie } from '#/lib/area'
import { areaLabel, findAreas } from '#/lib/catalog-constants'
import type { Area } from '#/lib/catalog-constants'
import { useArea } from '#/lib/useCatalog'

/** Header button + searchable city list (mobile: location screen, minus GPS). */
export function AreaPicker({ className }: { className?: string }) {
  const area = useArea()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const results = findAreas(query)

  async function choose(next: Area) {
    saveAreaCookie(next)
    setOpen(false)
    setQuery('')
    // Re-run loaders so server-rendered "near you" sections pick up the change.
    await router.invalidate()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cx(
          'h-9 items-center gap-1.5 rounded-control px-2.5 text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg',
          className,
        )}
      >
        <MapPinIcon size={16} />
        {areaLabel(area)}
        <CaretDownIcon size={12} />
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Your city"
        description="We show kitchens near you first."
      >
        <label htmlFor="area-search" className="sr-only">
          Search cities
        </label>
        <input
          id="area-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search, e.g. Brampton or Calgary"
          className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus:border-brand focus:outline-none"
        />
        <ul className="mt-3 max-h-72 overflow-y-auto">
          {results.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => void choose(a)}
                className="flex w-full items-center justify-between rounded-control px-3 py-2.5 text-left text-sm text-fg hover:bg-surface-hover"
              >
                <span>
                  {a.name}
                  <span className="ml-1.5 text-fg-muted">{a.province}</span>
                </span>
                {a.id === area.id ? (
                  <CheckIcon size={15} className="text-brand" />
                ) : null}
              </button>
            </li>
          ))}
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-fg-muted">
              No matching city yet.
            </li>
          ) : null}
        </ul>
      </Modal>
    </>
  )
}
