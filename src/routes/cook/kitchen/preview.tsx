import { createFileRoute } from '@tanstack/react-router'
import { ArrowSquareOutIcon } from '@phosphor-icons/react'
import { ButtonLink } from '#/components/ui/Button'
import { KitchenCard } from '#/components/store/KitchenCard'
import { myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/kitchen/preview')({
  component: () => (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">
        This is how your kitchen appears in search and on the home page.
      </p>
      <div className="max-w-sm">
        <KitchenCard kitchen={myKitchen} />
      </div>
      <ButtonLink
        to="/kitchen/$id"
        params={{ id: myKitchen.id }}
        variant="secondary"
        className="self-start"
        icon={<ArrowSquareOutIcon size={16} />}
      >
        Open full kitchen page
      </ButtonLink>
    </div>
  ),
})
