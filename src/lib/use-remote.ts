import { useCallback, useEffect, useRef, useState } from 'react'

export type Remote<T> = {
  data: T | null
  error: string | null
  /** True only for the first read, before there is anything to show. */
  loading: boolean
  reload: () => void
}

/**
 * A browser-only read for ported mobile helpers that use the module-level
 * browser client (so they can't run in a route loader during SSR). Re-reads
 * silently whenever the tab comes back into view, as mobile reloads on focus,
 * and keeps the last good data while a reload runs or if it fails. A new `key`
 * starts empty.
 */
export function useRemote<T>(
  load: () => Promise<T>,
  key: string,
  enabled: boolean,
): Remote<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(enabled)
  const loadRef = useRef(load)
  loadRef.current = load
  const seq = useRef(0)

  const reload = useCallback(() => {
    const id = ++seq.current
    loadRef
      .current()
      .then((value) => {
        if (id !== seq.current) return
        setData(value)
        setError(null)
      })
      .catch((err: unknown) => {
        if (id !== seq.current) return
        setError(err instanceof Error ? err.message : 'Could not load')
      })
      .finally(() => {
        if (id === seq.current) setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (!enabled) return
    // A new key (another leaderboard scope) starts empty rather than showing the old one.
    setData(null)
    setError(null)
    setLoading(true)
    reload()
    const onVisible = () => {
      if (document.visibilityState === 'visible') reload()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      seq.current++
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [key, enabled, reload])

  return { data, error, loading, reload }
}
