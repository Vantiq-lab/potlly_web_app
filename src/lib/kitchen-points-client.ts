import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchLeaderboard, fetchMyPoints } from './kitchen-points'
import type {
  Leaderboard,
  LeaderboardScope,
  PointsSummary,
} from './kitchen-points'

/**
 * Browser reads for the Kitchen Challenge, standing in for mobile's
 * kitchen-points-store. Points are only ever awarded by database triggers, so
 * these just read, and re-read silently whenever the tab comes back into view
 * (mobile reloads on focus). Data from the last good read is kept while a
 * reload runs or if it fails.
 */
type Remote<T> = {
  data: T | null
  error: string | null
  /** True only for the first read, before there is anything to show. */
  loading: boolean
  reload: () => void
}

function useRemote<T>(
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

/** `get_my_points`: lifetime and season points, voucher gates, setup, referrals. */
export function useKitchenPoints(enabled = true): Remote<PointsSummary> {
  return useRemote(fetchMyPoints, 'points', enabled)
}

/** `get_points_leaderboard` for this month: top 10 and the caller's place. */
export function useLeaderboard(scope: LeaderboardScope): Remote<Leaderboard> {
  return useRemote(() => fetchLeaderboard(scope), scope, true)
}
