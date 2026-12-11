import { supabase } from './web/supabase'

/** Mobile types these as expo-router `Href`s; on web they are mobile's paths, as plain strings. */
type Href = string

/**
 * Kitchen points (the Kitchen Challenge): the points ledger, the Uber voucher
 * ladder, the monthly leaderboard, and the referral program that pays into
 * them. Every write is server-side — triggers award points from orders,
 * reviews, kitchen setup and signups — so the app only reads, through
 * `get_my_points` and `get_points_leaderboard`
 * (`supabase/migrations/20261012000001_referrals.sql`, `…000002_kitchen_points_engine.sql`).
 */

/** Referral points a kitchen can earn per month; past it, events record 0 pts. */
export const REFERRAL_MONTHLY_CAP = 200

/** What a referral pays, and when. Mirrors the payout triggers. */
export const REFERRAL_RULES: { label: string; when: string; points: number }[] =
  [
    { label: 'Customer', when: 'Their first order is completed', points: 20 },
    {
      label: 'Cook',
      when: 'Their kitchen is set up and published',
      points: 30,
    },
    { label: 'Cook', when: 'Their kitchen completes 5 orders', points: 70 },
  ]

export const POINT_EVENT_LABELS: Record<string, string> = {
  referral_customer: 'Referred customer ordered',
  referral_chef_published: 'Referred cook went live',
  referral_chef_active: 'Referred cook’s 5th order',
  order_completed: 'Order completed',
  order_new_customer: 'New customer bonus',
  order_repeat_customer: 'Repeat customer bonus',
  order_fast_accept: 'Accepted within 10 minutes',
  order_on_time: 'Order ready on time',
  order_late: 'Order ready late',
  order_kitchen_cancel: 'Order cancelled by you',
  milestone_orders: 'Order milestone',
  streak_4w: 'Four weeks of orders in a row',
  review: 'Customer review',
  review_comment: 'Review with a comment',
  review_reply: 'Replied to a review',
  dish_review: 'Dish rating',
  dish_review_comment: 'Dish review with a comment',
  dish_review_reply: 'Replied to a dish review',
  kitchen_of_week: 'Kitchen of the Week',
}

export function pointEventLabel(kind: string): string {
  const known = POINT_EVENT_LABELS[kind]
  if (known) return known
  if (kind.startsWith('setup_')) {
    const step = SETUP_STEPS.find((s) => `setup_${s.key}` === kind)
    if (step) return `Setup: ${step.label.toLowerCase()}`
  }
  return 'Points'
}

export type GateMetric =
  'setup' | 'orders' | 'customers' | 'reviews' | 'rating' | 'cancelRate'

export type VoucherTier = {
  tier: number
  /** Lifetime points needed. */
  points: number
  /** The other things a kitchen must have done, measured by the server. */
  requirements: { label: string; metric: GateMetric; target: number }[]
}

/** The Uber voucher ladder: a kitchen can earn up to five, one per tier. Mirrors `tier_met`. */
export const VOUCHER_TIERS: readonly VoucherTier[] = [
  {
    tier: 1,
    points: 400,
    requirements: [
      { label: 'Kitchen setup complete', metric: 'setup', target: 1 },
      { label: '5 completed orders', metric: 'orders', target: 5 },
      { label: '1 customer review', metric: 'reviews', target: 1 },
    ],
  },
  {
    tier: 2,
    points: 800,
    requirements: [
      { label: '10 completed orders', metric: 'orders', target: 10 },
      { label: '6 different customers', metric: 'customers', target: 6 },
    ],
  },
  {
    tier: 3,
    points: 1300,
    requirements: [
      { label: '20 completed orders', metric: 'orders', target: 20 },
      { label: '5 customer reviews', metric: 'reviews', target: 5 },
      { label: 'Rating of 4.0★ or higher', metric: 'rating', target: 4 },
    ],
  },
  {
    tier: 4,
    points: 1900,
    requirements: [
      { label: '30 completed orders', metric: 'orders', target: 30 },
      {
        label: 'Under 10% cancelled by you',
        metric: 'cancelRate',
        target: 0.1,
      },
    ],
  },
  {
    tier: 5,
    points: 2600,
    requirements: [
      { label: '40 completed orders', metric: 'orders', target: 40 },
      { label: 'Rating of 4.5★ or higher', metric: 'rating', target: 4.5 },
    ],
  },
]

/** What the ladder's gates are measured on, as counted by the server. */
export type Gates = {
  setupDone: boolean
  countedOrders: number
  distinctCustomers: number
  countedReviews: number
  rating: number
  acceptedOrders: number
  kitchenCancels: number
}

const EMPTY_GATES: Gates = {
  setupDone: false,
  countedOrders: 0,
  distinctCustomers: 0,
  countedReviews: 0,
  rating: 0,
  acceptedOrders: 0,
  kitchenCancels: 0,
}

export type RewardStatus = 'pending' | 'issued' | 'rejected'

export type Reward = {
  tier: number
  status: RewardStatus
  /** Only present once issued. */
  voucherUrl: string | null
  unlockedAt: string
}

export type TierStatus =
  'issued' | 'pending' | 'declined' | 'reached' | 'next' | 'locked'

export type Ladder = {
  tiers: (VoucherTier & { status: TierStatus })[]
  /** The tier being worked on: the first without a reward. `null` once all five have one. */
  next: VoucherTier | null
  /** 0–1 of the way from the previous tier's points to `next`'s, so it restarts after each voucher. */
  progress: number
  pointsToGo: number
}

/**
 * Where a kitchen sits on the ladder. A tier with a reward row is settled
 * (pending, issued or declined); the first tier without one is the target —
 * `reached` once its points are in but the other requirements aren't, `next`
 * before that — and the rest are locked.
 */
export function buildLadder(
  lifetime: number,
  rewards: readonly Reward[] = [],
): Ladder {
  const byTier = new Map(rewards.map((r) => [r.tier, r]))
  const next = VOUCHER_TIERS.find((t) => !byTier.has(t.tier)) ?? null
  const nextIndex = next ? VOUCHER_TIERS.indexOf(next) : -1
  const floor = nextIndex > 0 ? VOUCHER_TIERS[nextIndex - 1].points : 0

  const tiers = VOUCHER_TIERS.map((t) => {
    const reward = byTier.get(t.tier)
    const status: TierStatus = reward
      ? reward.status === 'issued'
        ? 'issued'
        : reward.status === 'pending'
          ? 'pending'
          : 'declined'
      : t === next
        ? lifetime >= t.points
          ? 'reached'
          : 'next'
        : 'locked'
    return { ...t, status }
  })

  return {
    tiers,
    next,
    progress: next
      ? Math.max(0, Math.min(1, (lifetime - floor) / (next.points - floor)))
      : 1,
    pointsToGo: next ? Math.max(0, next.points - lifetime) : 0,
  }
}

/** One requirement against the server's counts: done, and what to show beside it. */
export function requirementProgress(
  req: VoucherTier['requirements'][number],
  gates: Gates,
): { done: boolean; value: string } {
  switch (req.metric) {
    case 'setup':
      return {
        done: gates.setupDone,
        value: gates.setupDone ? 'Done' : 'In progress',
      }
    case 'orders':
      return {
        done: gates.countedOrders >= req.target,
        value: `${gates.countedOrders} / ${req.target}`,
      }
    case 'customers':
      return {
        done: gates.distinctCustomers >= req.target,
        value: `${gates.distinctCustomers} / ${req.target}`,
      }
    case 'reviews':
      return {
        done: gates.countedReviews >= req.target,
        value: `${gates.countedReviews} / ${req.target}`,
      }
    case 'rating':
      return {
        done: gates.countedReviews > 0 && gates.rating >= req.target,
        value:
          gates.countedReviews > 0
            ? `${gates.rating.toFixed(1)}★`
            : 'No reviews yet',
      }
    case 'cancelRate': {
      const rate =
        gates.acceptedOrders > 0
          ? gates.kitchenCancels / gates.acceptedOrders
          : 0
      return { done: rate < req.target, value: `${Math.round(rate * 100)}%` }
    }
  }
}

/** The first of the next voucher's requirements the kitchen hasn't met, or `null`. */
export function firstOpenRequirement(
  ladder: Ladder,
  gates: Gates,
): VoucherTier['requirements'][number] | null {
  return (
    ladder.next?.requirements.find(
      (req) => !requirementProgress(req, gates).done,
    ) ?? null
  )
}

export type SetupStepKey =
  | 'cover_photo'
  | 'story'
  | 'hours'
  | 'handover'
  | 'etransfer'
  | 'gallery'
  | 'menu'
  | 'published'

/** The required setup steps, in the order a new kitchen would do them. */
export const SETUP_STEPS: {
  key: SetupStepKey
  label: string
  hint: string
  href: Href
}[] = [
  {
    key: 'cover_photo',
    label: 'Add a cover photo',
    hint: 'The first thing customers see',
    href: '/cook/kitchen/photos',
  },
  {
    key: 'story',
    label: 'Write your tagline and about',
    hint: 'At least 80 characters about you',
    href: '/cook/kitchen/edit',
  },
  {
    key: 'hours',
    label: 'Set your opening hours',
    hint: 'When you take orders',
    href: '/cook/kitchen/hours',
  },
  {
    key: 'handover',
    label: 'Set up delivery or pickup',
    hint: 'Where customers get their food',
    href: '/cook/kitchen/delivery',
  },
  {
    key: 'etransfer',
    label: 'Add your e-Transfer email',
    hint: 'So customers can pay you',
    href: '/cook/kitchen/ordering',
  },
  {
    key: 'gallery',
    label: 'Add 3 gallery photos',
    hint: 'Show your kitchen and your food',
    href: '/cook/kitchen/photos',
  },
  {
    key: 'menu',
    label: 'Add 5 dishes',
    hint: 'Each with a photo, price and description',
    href: '/cook/menu/dishes',
  },
  {
    key: 'published',
    label: 'Publish your kitchen',
    hint: 'Go live to customers',
    href: '/cook/kitchen/public',
  },
]

export type SetupSteps = Record<SetupStepKey, boolean>

export type PointEvent = {
  id: string
  kind: string
  points: number
  createdAt: string
  voided: boolean
}

export type ReferralSummary = {
  code: string
  signedUpCustomers: number
  signedUpChefs: number
  activeCustomers: number
  activeChefs: number
  /** Referral points this month, toward `cap`. */
  seasonPoints: number
  cap: number
}

export type Standing = {
  /** Place this month; `null` until the kitchen has points. */
  rank: number | null
  points: number
  /** Ranked kitchens in the scope. */
  total: number
  /** Rank of the kitchen just ahead, and how many points it is ahead by. */
  rankAbove: number | null
  gap: number | null
}

export type LeaderboardScope = 'city' | 'canada'

export type LeaderboardEntry = {
  rank: number
  kitchenId: string
  name: string
  imageUrl: string | null
  area: string
  points: number
  orders: number
  isMe: boolean
}

export type Leaderboard = {
  /** The scope actually used: a kitchen with no area is compared nationally. */
  scope: LeaderboardScope
  city: string | null
  seasonStart: string
  entries: LeaderboardEntry[]
  me: Standing
}

export type PointsSummary = {
  lifetime: number
  /** Points this month (the season). */
  season: number
  /** First day of the season, `YYYY-MM-DD` (Toronto). */
  seasonStart: string
  recent: PointEvent[]
  referral: ReferralSummary
  setup: SetupSteps
  gates: Gates
  rewards: Reward[]
  /** Where the kitchen stands this month, in its city and in Canada. */
  standing: { cityName: string | null; city: Standing; canada: Standing }
}

/**
 * Uppercased with spaces and stray punctuation removed, for the sign-up field.
 * The server normalises again (and accepts a code without `POT-`), so this is
 * only cosmetic.
 */
export function normalizeReferralCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9-]/g, '')
}

/** The hero's one-line place this month: city first, then Canada, else an invitation. */
export function rankLine(standing: PointsSummary['standing']): string {
  if (standing.city.rank !== null && standing.cityName) {
    return `#${standing.city.rank} in ${standing.cityName} this month`
  }
  if (standing.canada.rank !== null)
    return `#${standing.canada.rank} in Canada this month`
  return 'Earn points to join the ranking'
}

/** "October" for a season starting 2026-10-01. */
export function monthName(seasonStart: string): string {
  const [year, month] = seasonStart.split('-').map(Number)
  if (!year || !month) return 'This month'
  return new Date(year, month - 1, 1).toLocaleDateString('en-CA', {
    month: 'long',
  })
}

export function referralShareMessage(code: string): string {
  return [
    'I cook on Potlly, the app for home-cooked Nigerian and African food across Canada.',
    `Download Potlly and enter my code ${code} when you sign up — to order, or to open your own kitchen.`,
  ].join('\n\n')
}

function count(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function pointEvent(value: unknown): PointEvent[] {
  if (!value || typeof value !== 'object') return []
  const row = value as Record<string, unknown>
  if (typeof row.id !== 'string' || typeof row.kind !== 'string') return []
  return [
    {
      id: row.id,
      kind: row.kind,
      points: count(row.points),
      createdAt: typeof row.created_at === 'string' ? row.created_at : '',
      voided: row.voided === true,
    },
  ]
}

function obj(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {}
}

function standing(value: unknown): Standing {
  const row = obj(value)
  const nullable = (v: unknown) =>
    v === null || v === undefined ? null : count(v)
  return {
    rank: nullable(row.rank),
    points: count(row.points),
    total: count(row.total),
    rankAbove: nullable(row.rank_above),
    gap: nullable(row.gap),
  }
}

function reward(value: unknown): Reward[] {
  const row = obj(value)
  const status = row.status
  if (status !== 'pending' && status !== 'issued' && status !== 'rejected')
    return []
  return [
    {
      tier: count(row.tier),
      status,
      voucherUrl: typeof row.voucher_url === 'string' ? row.voucher_url : null,
      unlockedAt: typeof row.unlocked_at === 'string' ? row.unlocked_at : '',
    },
  ]
}

/** Only a JSON `true` counts, matching the server's `setup_done`. */
function setupSteps(value: unknown): SetupSteps {
  const row = obj(value)
  return Object.fromEntries(
    SETUP_STEPS.map((step) => [step.key, row[step.key] === true]),
  ) as SetupSteps
}

function gates(value: unknown): Gates {
  const row = obj(value)
  return {
    ...EMPTY_GATES,
    setupDone: row.setup_done === true,
    countedOrders: count(row.counted_orders),
    distinctCustomers: count(row.distinct_customers),
    countedReviews: count(row.counted_reviews),
    rating: count(row.rating),
    acceptedOrders: count(row.accepted_orders),
    kitchenCancels: count(row.kitchen_cancels),
  }
}

export async function fetchMyPoints(): Promise<PointsSummary> {
  const { data, error } = await supabase.rpc('get_my_points')
  if (error) throw error

  const row = obj(data)
  const referral = obj(row.referral)
  const recent = Array.isArray(row.recent) ? row.recent : []
  const rewards = Array.isArray(row.rewards) ? row.rewards : []
  const place = obj(row.standing)

  return {
    lifetime: count(row.lifetime),
    season: count(row.season),
    seasonStart: typeof row.season_start === 'string' ? row.season_start : '',
    recent: recent.flatMap(pointEvent),
    referral: {
      code: typeof referral.code === 'string' ? referral.code : '',
      signedUpCustomers: count(referral.signed_up_customers),
      signedUpChefs: count(referral.signed_up_chefs),
      activeCustomers: count(referral.active_customers),
      activeChefs: count(referral.active_chefs),
      seasonPoints: count(referral.season_points),
      cap: count(referral.cap) || REFERRAL_MONTHLY_CAP,
    },
    setup: setupSteps(row.setup),
    gates: gates(row.gates),
    rewards: rewards.flatMap(reward),
    standing: {
      cityName: typeof place.city_name === 'string' ? place.city_name : null,
      city: standing(place.city),
      canada: standing(place.canada),
    },
  }
}

function entry(value: unknown): LeaderboardEntry[] {
  const row = obj(value)
  if (typeof row.kitchen_id !== 'string') return []
  return [
    {
      rank: count(row.rank),
      kitchenId: row.kitchen_id,
      name: typeof row.name === 'string' ? row.name : 'Kitchen',
      imageUrl:
        typeof row.image_url === 'string' && row.image_url
          ? row.image_url
          : null,
      area: typeof row.area === 'string' ? row.area : '',
      points: count(row.points),
      orders: count(row.orders),
      isMe: row.is_me === true,
    },
  ]
}

export async function fetchLeaderboard(
  scope: LeaderboardScope,
): Promise<Leaderboard> {
  const { data, error } = await supabase.rpc('get_points_leaderboard', {
    p_scope: scope,
  })
  if (error) throw error

  const row = obj(data)
  return {
    scope: row.scope === 'canada' ? 'canada' : 'city',
    city: typeof row.city === 'string' ? row.city : null,
    seasonStart: typeof row.season_start === 'string' ? row.season_start : '',
    entries: (Array.isArray(row.entries) ? row.entries : []).flatMap(entry),
    me: standing(row.me),
  }
}
