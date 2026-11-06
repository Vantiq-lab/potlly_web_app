import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Card } from '#/components/ui/Card'
import { Toggle } from '#/components/ui/Field'

export const Route = createFileRoute('/cook/settings/notifications')({
  component: Notifications,
})

// TODO(data): profiles.notification_prefs { newOrders, productNews }; browser alerts are local to this device.
function Notifications() {
  const [newOrders, setNewOrders] = useState(true)
  const [browser, setBrowser] = useState(false)
  const [sound, setSound] = useState(true)
  const [news, setNews] = useState(false)
  return (
    <Card className="divide-y divide-line">
      <div className="p-5">
        <Toggle
          label="New order requests"
          description="Get notified on your phone when a customer sends a request."
          checked={newOrders}
          onChange={setNewOrders}
        />
      </div>
      <div className="p-5">
        <Toggle
          label="Browser alerts"
          description="Show a desktop notification while the console is open in this browser."
          checked={browser}
          onChange={setBrowser}
        />
      </div>
      <div className="p-5">
        <Toggle
          label="Play a sound"
          description="Chime when a new request lands on the board."
          checked={sound}
          onChange={setSound}
        />
      </div>
      <div className="p-5">
        <Toggle
          label="Potlly news and offers"
          description="Occasional updates about features and promotions."
          checked={news}
          onChange={setNews}
        />
      </div>
    </Card>
  )
}
