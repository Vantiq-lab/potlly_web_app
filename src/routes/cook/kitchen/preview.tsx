import { createFileRoute } from '@tanstack/react-router'
import { ArrowSquareOutIcon } from '@phosphor-icons/react'
import { ButtonLink } from '#/components/ui/Button'
import { KitchenCard } from '#/components/store/KitchenCard'
import { fetchMyKitchen } from '#/lib/catalog-server'

export const Route = createFileRoute('/cook/kitchen/preview')({
  loader: () => fetchMyKitchen(),
  component: Preview,
})

function Preview() {
  const kitchen = Route.useLoaderData()
  if (!kitchen) {
    return (
      <p className="text-sm text-fg-muted">
        We couldn't find a kitchen for this account.
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">
        This is how your kitchen appears in search and on the home page.
        {kitchen.isPublished
          ? ''
          : ' It is not published yet, so customers cannot see it.'}
      </p>
      <div className="max-w-sm">
        <KitchenCard kitchen={kitchen} />
      </div>
      {kitchen.isPublished ? (
        <ButtonLink
          to="/kitchen/$id"
          params={{ id: kitchen.id }}
          variant="secondary"
          className="self-start"
          icon={<ArrowSquareOutIcon size={16} />}
        >
          Open full kitchen page
        </ButtonLink>
      ) : null}
    </div>
  )
}
