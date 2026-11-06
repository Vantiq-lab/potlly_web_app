import { createServerFn } from '@tanstack/react-start'
import { redirect } from '@tanstack/react-router'
import { getSupabaseServerClient } from './supabase/server'

export type AccountRole = 'customer' | 'chef'

export interface Session {
  userId: string
  email: string | null
  /** From profiles.role, which a trigger protects. Never from user_metadata. */
  role: AccountRole
}

/** Reads the signed-in user (verified with Supabase Auth) and their role from profiles. */
export const fetchSession = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Session | null> => {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) return null

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle<{ role: string }>()

    return {
      userId: data.user.id,
      email: data.user.email ?? null,
      role: profile?.role === 'chef' ? 'chef' : 'customer',
    }
  },
)

/** For beforeLoad: send signed-out visitors to sign-in, then back here. */
export function requireSession(
  session: Session | null,
  href: string,
): asserts session is Session {
  if (!session) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({ to: '/sign-in', search: { redirect: href } })
  }
}
