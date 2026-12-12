import { useRemote } from './use-remote'
import type { Remote } from './use-remote'
import { fetchLeaderboard, fetchMyPoints } from './kitchen-points'
import type {
  Leaderboard,
  LeaderboardScope,
  PointsSummary,
} from './kitchen-points'

// Browser reads for the Kitchen Challenge, standing in for mobile's
// kitchen-points-store. Points are only ever awarded by database triggers, so
// these just read (see `useRemote` for the refresh rules).

/** `get_my_points`: lifetime and season points, voucher gates, setup, referrals. */
export function useKitchenPoints(enabled = true): Remote<PointsSummary> {
  return useRemote(fetchMyPoints, 'points', enabled)
}

/** `get_points_leaderboard` for this month: top 10 and the caller's place. */
export function useLeaderboard(scope: LeaderboardScope): Remote<Leaderboard> {
  return useRemote(() => fetchLeaderboard(scope), scope, true)
}
