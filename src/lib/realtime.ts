// Ported verbatim from HomeCookVenture/src/lib/realtime.ts (supabase import points at the web shim). Keep in sync with mobile.
import type { RealtimeChannel } from '@supabase/supabase-js'

import { supabase } from './web/supabase'

/**
 * Shared Realtime channels, ref-counted by key.
 *
 * `supabase.channel(topic)` hands back any channel it already has for that
 * topic, and adding `.on()` to one that's subscribed throws. That happens when
 * a layout is mounted twice (pushing a `(customer)` route from a root-level
 * screen stacks a second copy), and on a quick unmount/remount, since a removed
 * channel keeps its topic until the server acknowledges the leave. So:
 *
 * - callers with the same key share one channel — the first caller's `build`
 *   wires it, so a key must belong to one store method;
 * - each channel built gets a fresh topic, so it never meets one still leaving.
 *
 * Returns the release; the channel is removed when the last holder releases.
 */
const shared = new Map<string, { channel: RealtimeChannel; refs: number }>()
let generation = 0

export function joinChannel(
  key: string,
  build: (channel: RealtimeChannel) => RealtimeChannel,
): () => void {
  let entry = shared.get(key)
  if (!entry) {
    generation++
    entry = {
      channel: build(supabase.channel(`${key}:${generation}`)).subscribe(),
      refs: 0,
    }
    shared.set(key, entry)
  }
  const joined = entry
  joined.refs++

  let released = false
  return () => {
    if (released) return
    released = true
    joined.refs--
    if (joined.refs > 0) return
    if (shared.get(key) === joined) shared.delete(key)
    void supabase.removeChannel(joined.channel)
  }
}
