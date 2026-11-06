import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { LinkTabs } from '#/components/ui/Tabs'

export const Route = createFileRoute('/cook/settings')({
  component: () => (
    <>
      <PageHeader
        title="Settings"
        description="Your account, alerts and support."
      />
      <div className="mb-6 border-b border-line pb-4">
        <LinkTabs
          label="Settings sections"
          tabs={[
            { to: '/cook/settings', label: 'Account', exact: true },
            { to: '/cook/settings/notifications', label: 'Notifications' },
            { to: '/cook/settings/status', label: 'Account status' },
            { to: '/cook/settings/feedback', label: 'Feedback' },
            { to: '/cook/settings/help', label: 'Help' },
          ]}
        />
      </div>
      <div className="max-w-2xl">
        <Outlet />
      </div>
    </>
  ),
})
