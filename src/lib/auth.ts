import { getSupabaseBrowserClient } from './supabase/client'
import { TERMS_VERSION } from './terms'
import type { AccountRole } from './session'

/**
 * Browser-side auth actions, mirroring HomeCookVenture/src/lib/auth.ts.
 * After any of these, call router.invalidate() so the root beforeLoad re-reads the session.
 */
export async function signIn(email: string, password: string) {
  const { error } = await getSupabaseBrowserClient().auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw error
}

export async function signUp(params: {
  email: string
  password: string
  fullName: string
  role: AccountRole
  referralCode?: string
}): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await getSupabaseBrowserClient().auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      // Signup triggers read these: profile row, chef stub kitchen, referral row.
      data: {
        full_name: params.fullName.trim(),
        role: params.role,
        terms_accepted_at: new Date().toISOString(),
        terms_version: TERMS_VERSION,
        ...(params.referralCode
          ? { referral_code: params.referralCode.trim().toUpperCase() }
          : {}),
      },
    },
  })
  if (error) throw error
  // No session means the project requires email confirmation first.
  return { needsConfirmation: !data.session }
}

export async function signOut() {
  const { error } = await getSupabaseBrowserClient().auth.signOut()
  if (error) throw error
}
