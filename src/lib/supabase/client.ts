import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

let browserClient: SupabaseClient | undefined

/**
 * Browser Supabase client. Sessions live in cookies (via @supabase/ssr) so the
 * server sees the same session during SSR. Only call this in the browser.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  browserClient ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  return browserClient
}
