import { createFileRoute } from '@tanstack/react-router'
import { PlusIcon } from '@phosphor-icons/react'
import { Card } from '#/components/ui/Card'
import { FoodThumb } from '#/components/domain'
import { myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/kitchen/photos')({
  component: () => (
    <Card className="p-5">
      <h2 className="text-[15px] font-semibold text-fg">Kitchen photos</h2>
      <p className="mt-1 text-sm text-fg-muted">
        The first photo is your cover. Kitchens with a cover photo can be
        featured as Kitchen of the week.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <FoodThumb
          label="Cover photo"
          tone={myKitchen.tone}
          className="aspect-4/3 rounded-tile"
        />
        <FoodThumb
          label="Kitchen photo"
          tone="promo"
          className="aspect-4/3 rounded-tile"
        />
        <button
          type="button"
          className="flex aspect-4/3 flex-col items-center justify-center gap-1.5 rounded-tile border border-dashed border-line-strong text-sm text-fg-muted hover:border-brand hover:text-fg"
        >
          <PlusIcon size={20} />
          Add photo
        </button>
      </div>
    </Card>
  ),
})
