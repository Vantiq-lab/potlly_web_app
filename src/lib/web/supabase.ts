import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseBrowserClient } from '../supabase/client'

/**
 * `supabase` for files ported from mobile (which import a module-level client).
 * The browser client is created on first use, so merely importing a ported
 * module during SSR never touches it. Browser-only at call time.
 */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const client = getSupabaseBrowserClient()
    const value: unknown = Reflect.get(client, prop)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
