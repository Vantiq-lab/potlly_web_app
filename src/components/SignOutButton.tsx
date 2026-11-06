import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { Button } from './ui/Button'
import { signOut } from '#/lib/auth'

export function SignOutButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  return (
    <Button
      variant="secondary"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          await signOut()
        } finally {
          await router.invalidate()
          await router.navigate({ to: '/' })
        }
      }}
    >
      {busy ? 'Signing out...' : 'Sign out'}
    </Button>
  )
}
