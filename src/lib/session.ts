import { createServerFn } from '@tanstack/react-start'
import { redirect } from '@tanstack/react-router'
import { getSupabaseServerClient } from './supabase/server'

export type AccountRole = 'customer' | 'chef'

export interface Session {
  userId: string
  email: string | null
  /** From profiles.role, which a trigger protects. Never from user_metadata. */
  role: AccountRole
  /** profiles.full_name; empty when not set. */
  fullName: string
}

/** Reads the signed-in user (verified with Supabase Auth) and their role from profiles. */
export const fetchSession = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Session | null> => {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.auth.getUser()
    if (error) return null

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', data.user.id)
      .maybeSingle<{ role: string; full_name: string | null }>()

    if (!profile && import.meta.env.DEV) {
      // "profiles: read own" always allows this, so a miss usually means the
      // query ran without the user's JWT (cookies not reaching this client).
      console.warn(
        `[session] user ${data.user.id} has no readable profiles row; treating as customer`,
      )
    }

    return {
      userId: data.user.id,
      email: data.user.email ?? null,
      role: profile?.role === 'chef' ? 'chef' : 'customer',
      fullName: profile?.full_name ?? '',
    }
  },
)

/** For beforeLoad: send signed-out visitors to sign-in, then back here. */
export function requireSession(
  session: Session | null,
  href: string,
): asserts session is Session {
  if (!session) {
    throw redirect({ to: '/sign-in', search: { redirect: href } })
  }
}
