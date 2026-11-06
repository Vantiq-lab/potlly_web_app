import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { Toggle } from '#/components/ui/Field'
import { requireSession } from '#/lib/session'

export const Route = createFileRoute('/_store/account/notifications')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  component: Prefs,
})

// TODO(data): profiles.notification_prefs.productNews
function Prefs() {
  const [news, setNews] = useState(true)
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Email and news"
        description="Order updates always show in your inbox on Potlly."
      />
      <Card className="p-5">
        <Toggle
          label="Potlly news and offers"
          description="New kitchens in your city, seasonal menus and promotions."
          checked={news}
          onChange={setNews}
        />
      </Card>
    </div>
  )
}
