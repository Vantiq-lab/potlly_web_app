import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'

export const Route = createFileRoute('/_store/about')({
  component: () => (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="About Potlly" />
      <div className="flex flex-col gap-4 text-[15px] leading-relaxed text-fg-muted">
        <p>
          Potlly connects people in Canada with local food entrepreneurs making
          Nigerian and African food. The kind of egusi, jollof and suya you grew
          up with, from a kitchen in your city.
        </p>
        <p>
          Kitchens set their own menus, hours and prices. You send an order
          request, the kitchen accepts it, and you pay them directly with cash
          or Interac e-Transfer.
        </p>
      </div>
    </div>
  ),
})
