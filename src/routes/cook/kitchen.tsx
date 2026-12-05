import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { LinkTabs } from '#/components/ui/Tabs'
import { useMyKitchen } from '#/components/cook/KitchenForm'

export const Route = createFileRoute('/cook/kitchen')({
  component: KitchenLayout,
})

// Each tab is its own form with its own Save button, writing the chef's
// `kitchens` row (and `kitchen_private` on Pickup and payment). Mirrors the
// separate edit screens under mobile's app/cook/kitchen/.
function KitchenLayout() {
  const kitchen = useMyKitchen()
  return (
    <>
      <PageHeader
        title="Kitchen profile"
        description={
          kitchen
            ? `How ${kitchen.name} appears to customers, and how you take orders.`
            : 'How your kitchen appears to customers, and how you take orders.'
        }
      />
      {kitchen ? (
        <>
          <div className="mb-6 border-b border-line pb-4">
            <LinkTabs
              label="Kitchen settings"
              tabs={[
                { to: '/cook/kitchen', label: 'Profile', exact: true },
                { to: '/cook/kitchen/photos', label: 'Photos' },
                { to: '/cook/kitchen/hours', label: 'Hours' },
                { to: '/cook/kitchen/delivery', label: 'Delivery' },
                { to: '/cook/kitchen/ordering', label: 'Ordering' },
                { to: '/cook/kitchen/payment', label: 'Pickup and payment' },
                { to: '/cook/kitchen/preview', label: 'Public preview' },
              ]}
            />
          </div>
          <div className="max-w-3xl">
            <Outlet />
          </div>
        </>
      ) : (
        <Card className="max-w-3xl p-5">
          <h2 className="text-[15px] font-semibold text-fg">
            We couldn't find your kitchen
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            Refresh this page. If it keeps happening, contact us from Help and
            we'll sort it out.
          </p>
        </Card>
      )}
    </>
  )
}
