import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { buttonClass } from '#/components/ui/Button'
import { FormError } from '#/components/ui/FormError'
import { fetchSession } from '#/lib/session'
import { getSupabaseBrowserClient } from '#/lib/supabase/client'
import type { EmailOtpType } from '@supabase/supabase-js'

export const Route = createFileRoute('/_auth/auth/callback')({
  head: () => ({ meta: [{ title: 'Signing you in | Potlly' }] }),
  component: AuthCallback,
})

const OTP_TYPES: EmailOtpType[] = [
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]

/**
 * Landing page for email confirmation links (signUp's emailRedirectTo).
 * Handles both link styles: PKCE (?code=) and token hash (?token_hash=&type=).
 * Password reset links go straight to /reset-password, but a recovery token
 * landing here is forwarded there too.
 * Requires the origin on Supabase's Redirect URLs allow-list, or Supabase falls
 * back to the Site URL.
 */
async function resolveLink(): Promise<
  { ok: true; recovery: boolean } | { ok: false; message: string }
> {
  const url = new URL(window.location.href)
  const params = new URLSearchParams(url.hash.slice(1))
  url.searchParams.forEach((value, key) => {
    if (!params.has(key)) params.set(key, value)
  })

  const errorCode = params.get('error_code')
  const errorDescription = params.get('error_description')
  if (errorCode || errorDescription) {
    return {
      ok: false,
      message:
        errorCode === 'otp_expired'
          ? 'That link has expired or was already used. Sign in, or sign up again to get a new one.'
          : (errorDescription ?? 'That link did not work.'),
    }
  }

  const supabase = getSupabaseBrowserClient()
  const rawType = params.get('type')
  const type = OTP_TYPES.find((t) => t === rawType) ?? null
  const tokenHash = params.get('token_hash')
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    })
    if (error) return { ok: false, message: error.message }
    return { ok: true, recovery: type === 'recovery' }
  }

  // Waits for the client's own startup, which exchanges ?code= when present.
  const { data } = await supabase.auth.getSession()
  if (data.session) return { ok: true, recovery: type === 'recovery' }

  const code = params.get('code')
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return { ok: true, recovery: type === 'recovery' }
    return {
      ok: false,
      message: /verifier/i.test(error.message)
        ? 'Your email is confirmed. Sign in to continue.'
        : 'That link has expired or was already used. Try signing in.',
    }
  }

  return { ok: false, message: 'This page only works from an email link.' }
}

function AuthCallback() {
  const router = useRouter()
  const [message, setMessage] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    void (async () => {
      const result = await resolveLink()
      // Drop the one-time code or token so a refresh doesn't replay it.
      window.history.replaceState(null, '', '/auth/callback')
      if (!result.ok) {
        setMessage(result.message)
        return
      }
      if (result.recovery) {
        await router.navigate({ to: '/reset-password', replace: true })
        return
      }
      const session = await fetchSession()
      await router.invalidate()
      await router.navigate({
        to: session?.role === 'chef' ? '/cook' : '/',
        replace: true,
      })
    })()
  }, [router])

  if (!message) {
    return <p className="text-fg-muted">Signing you in...</p>
  }

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">
        Couldn't finish signing in
      </h1>
      <div className="mt-6 flex flex-col gap-4">
        <FormError message={message} />
        <Link to="/sign-in" className={buttonClass('primary', 'md') + ' h-11'}>
          Go to sign in
        </Link>
      </div>
    </>
  )
}
