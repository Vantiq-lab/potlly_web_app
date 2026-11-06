import { Link, createFileRoute } from '@tanstack/react-router'
import { HeartIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'

export const Route = createFileRoute('/_store/saved')({
  component: Saved,
})

// TODO(favourites): device-local saved kitchens/dishes (localStorage, like mobile's
// favorites-store; there is no table). Needs save buttons on kitchen and dish cards.
function Saved() {
  return (
    <>
      <PageHeader title="Saved" description="Saved on this browser only." />
      <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-line px-4 py-14 text-center">
        <HeartIcon size={28} weight="light" className="text-fg-subtle" />
        <p className="font-medium text-fg">Nothing saved yet</p>
        <p className="max-w-sm text-sm text-fg-muted">
          Saving kitchens and dishes is coming to the web soon. In the meantime,{' '}
          <Link to="/search" className="font-medium text-brand">
            search
          </Link>{' '}
          for your favourites.
        </p>
      </div>
    </>
  )
}
