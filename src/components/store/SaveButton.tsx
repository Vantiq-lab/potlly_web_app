import { HeartIcon } from '@phosphor-icons/react'
import { cx } from '#/lib/cx'
import { useFavorites } from '#/lib/favorites'

/** Heart toggle for a kitchen or dish (saved on this browser). */
export function SaveButton({
  kind,
  id,
  name,
  className,
}: {
  kind: 'kitchen' | 'dish'
  id: string
  name: string
  className?: string
}) {
  const fav = useFavorites()
  const saved = (kind === 'kitchen' ? fav.kitchenIds : fav.dishIds).includes(id)
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
      title={saved ? 'Saved' : 'Save'}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (kind === 'kitchen') fav.toggleKitchen(id)
        else fav.toggleDish(id)
      }}
      className={cx(
        'flex size-8 items-center justify-center rounded-full transition-transform duration-200 active:scale-90',
        saved ? 'text-brand' : 'text-fg-muted hover:text-fg',
        className,
      )}
    >
      <HeartIcon size={18} weight={saved ? 'fill' : 'regular'} />
    </button>
  )
}
