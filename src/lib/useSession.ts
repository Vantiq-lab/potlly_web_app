import { useRouteContext } from '@tanstack/react-router'
import type { Session } from './session'

/** The signed-in user from the root route's context, or null. */
export function useSession(): Session | null {
  return useRouteContext({ from: '__root__', select: (c) => c.session })
}
