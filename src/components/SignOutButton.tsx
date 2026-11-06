import { useState } from 'react'
import { toast } from 'sonner'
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
        } catch {
          toast.error('Could not sign out. Try again.')
          setBusy(false)
          return
        }
        await router.invalidate()
        toast.success('Signed out')
        await router.navigate({ to: '/' })
      }}
    >
      {busy ? 'Signing out...' : 'Sign out'}
    </Button>
  )
}
