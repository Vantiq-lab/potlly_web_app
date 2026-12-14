import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { Button } from '#/components/ui/Button'
import { FormError } from '#/components/ui/FormError'
import { getSupabaseBrowserClient } from '#/lib/supabase/client'

/**
 * The unsubscribe link in every order email (sent by mobile's `notify-order`
 * Edge Function) lands here with `?token=`. It works signed out. Nothing
 * changes until the button is pressed, because mail scanners open every link
 * in an email and would otherwise unsubscribe people. `unsubscribe_order_emails`
 * only turns `notification_prefs.emailOrders` off for the token's owner.
 */
export const Route = createFileRoute('/_auth/email-preferences')({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === 'string' ? search.token : '',
  }),
  head: () => ({
    meta: [
      { title: 'Order emails | Potlly' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: EmailPreferences,
})

type State = 'idle' | 'busy' | 'done' | 'bad'

function EmailPreferences() {
  const { token } = Route.useSearch()
  const [state, setState] = useState<State>(token ? 'idle' : 'bad')
  const [error, setError] = useState<string | null>(null)

  async function onUnsubscribe() {
    setState('busy')
    setError(null)
    const { data, error: rpcError } = await getSupabaseBrowserClient().rpc(
      'unsubscribe_order_emails',
      { p_token: token },
    )
    if (rpcError) {
      setError('Something went wrong. Please try again.')
      setState('idle')
      return
    }
    setState(data === true ? 'done' : 'bad')
  }

  if (state === 'bad') {
    return (
      <>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
          Link not valid
        </h1>
        <p className="mt-2 text-fg-muted">
          This unsubscribe link didn't work. You can turn order emails off in
          your notification settings instead.
        </p>
        <SettingsLinks />
      </>
    )
  }

  if (state === 'done') {
    return (
      <>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
          Order emails are off
        </h1>
        <p className="mt-2 text-fg-muted">
          You'll still get order updates in the Potlly app. You can turn emails
          back on any time in your notification settings.
        </p>
        <SettingsLinks />
      </>
    )
  }

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
        Turn off order emails?
      </h1>
      <p className="mt-2 text-fg-muted">
        You'll stop getting emails about orders and custom requests. Order
        updates still reach you in the Potlly app.
      </p>
      <div className="mt-8 flex flex-col gap-4">
        <FormError message={error} />
        <Button
          className="h-11"
          disabled={state === 'busy'}
          onClick={onUnsubscribe}
        >
          {state === 'busy' ? 'Turning off...' : 'Turn off order emails'}
        </Button>
      </div>
    </>
  )
}

function SettingsLinks() {
  return (
    <p className="mt-6 text-sm text-fg-muted">
      Signed in?{' '}
      <Link to="/account/notifications" className="font-medium text-brand">
        Your settings
      </Link>{' '}
      or, for cooks,{' '}
      <Link
        to="/cook/settings/notifications"
        className="font-medium text-brand"
      >
        kitchen settings
      </Link>
      .
    </p>
  )
}
