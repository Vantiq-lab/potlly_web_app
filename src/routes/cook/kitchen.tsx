import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Button } from '#/components/ui/Button'
import { LinkTabs } from '#/components/ui/Tabs'
import { myKitchen } from '#/lib/mock'

export const Route = createFileRoute('/cook/kitchen')({
  component: KitchenLayout,
})

// TODO(data): kitchens (owner row), kitchen_private (pickup address, e-Transfer email),
// storage buckets kitchen-photos.
function KitchenLayout() {
  return (
    <>
      <PageHeader
        title="Kitchen profile"
        description={`How ${myKitchen.name} appears to customers, and how you take orders.`}
        actions={<Button>Save changes</Button>}
      />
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
  )
}
