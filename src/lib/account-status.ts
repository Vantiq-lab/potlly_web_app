/**
 * Account status — the health check behind `/cook/settings/account-status`.
 *
 * Everything here is pure. `account-status-store` does the Supabase round trip
 * and hands the result over as an `AccountSnapshot`; this file turns that into
 * the sections, per-check verdicts and headline standing the screen renders.
 *
 * The backend has no notion of a suspended or "under review" account, so no
 * check ever invents one. A kitchen is either live, hidden by its own owner, or
 * missing something it needs before customers can order.
 */
import type { Kitchen } from './catalog'

/** Mobile types these as expo-router `Href`s; on web they are mobile's paths, as plain strings. */
type Href = string

/** What one check found. `unknown` = the read for it failed. */
export type CheckTone = 'ok' | 'warn' | 'error' | 'unknown'

export type AccountCheck = {
  key: string
  label: string
  detail: string
  tone: CheckTone
  /** Required checks must pass before a kitchen can take orders. */
  required: boolean
  /** Where the chef fixes it. */
  href?: Href
}

export type AccountSection = {
  key: string
  title: string
  checks: AccountCheck[]
}

/** The headline verdict at the top of the screen. */
export type AccountStanding =
  'live' | 'attention' | 'hidden' | 'blocked' | 'unknown'

export type AccountSnapshot = {
  /** The auth user as the server returned it, not the cached session. */
  user: { id: string; email: string | null; emailConfirmed: boolean }
  /** The caller's own `profiles` row. `null` when the row is missing. */
  profile: { role: string; fullName: string | null } | null
  kitchen: Kitchen | null
  /**
   * True when opening hours were actually saved. `kitchens.operating_hours`
   * starts as `{}` and `normalizeOperatingHours` fills in a default week, so
   * the domain object alone can't tell "set" from "never touched".
   */
  hoursSet: boolean
  dishCount: number
  availableDishCount: number
  reviewCount: number
  unansweredReviewCount: number
  /** Reads that failed. Their checks come back as `unknown` rather than `ok`. */
  unavailable: { menu: boolean; reviews: boolean }
  /** ISO timestamp of the round trip. */
  checkedAt: string
}

const TONE_RANK: Record<CheckTone, number> = {
  ok: 0,
  unknown: 1,
  warn: 2,
  error: 3,
}

function tone(ok: boolean, whenFailed: CheckTone): CheckTone {
  return ok ? 'ok' : whenFailed
}

function accountSection(snapshot: AccountSnapshot): AccountSection {
  const { user, profile, kitchen } = snapshot
  const isChef = profile?.role === 'chef'

  return {
    key: 'account',
    title: 'Account',
    checks: [
      {
        key: 'session',
        label: 'Signed in',
        detail: user.email ?? 'Session verified with Potlly',
        tone: 'ok',
        required: true,
      },
      {
        key: 'email',
        label: 'Email confirmed',
        detail: user.emailConfirmed
          ? 'Your address is confirmed'
          : 'Open the confirmation link we emailed you',
        tone: tone(user.emailConfirmed, 'warn'),
        required: false,
      },
      {
        key: 'role',
        label: 'Chef account',
        detail: profile
          ? isChef
            ? 'Your profile is set up to run a kitchen'
            : 'This profile is a customer account — contact support to switch it'
          : 'We couldn’t find your profile record',
        tone: tone(isChef, 'error'),
        required: true,
        href: isChef ? undefined : '/cook/settings/help',
      },
      {
        key: 'kitchen-record',
        label: 'Kitchen record',
        detail: kitchen
          ? kitchen.name
          : snapshot.unavailable.menu
            ? 'We couldn’t read your kitchen just now'
            : 'No kitchen is attached to this account',
        tone: kitchen ? 'ok' : snapshot.unavailable.menu ? 'unknown' : 'error',
        required: true,
      },
    ],
  }
}

function kitchenSection(kitchen: Kitchen, hoursSet: boolean): AccountSection {
  const hasDetails =
    kitchen.tagline.trim().length > 0 &&
    kitchen.about.trim().length > 0 &&
    kitchen.area.trim().length > 0
  const hasPhone = kitchen.phoneE164.trim().length > 0
  const hasDelivery =
    kitchen.deliveryAreas.length > 0 && kitchen.deliveryEta.trim().length > 0

  return {
    key: 'kitchen',
    title: 'Kitchen',
    checks: [
      {
        key: 'visibility',
        label: kitchen.isPublished ? 'Live on Potlly' : 'Hidden from customers',
        detail: kitchen.isPublished
          ? 'Customers can find your kitchen in search'
          : 'You turned visibility off — turn it back on when you’re ready',
        tone: tone(kitchen.isPublished, 'warn'),
        required: false,
        href: '/cook/kitchen/public',
      },
      {
        key: 'contact',
        label: 'Contact number',
        detail: hasPhone
          ? `Orders reach you on ${kitchen.phoneE164}`
          : 'Without a number, customers can’t place an order',
        tone: tone(hasPhone, 'error'),
        required: true,
        href: '/cook/kitchen/edit',
      },
      {
        key: 'details',
        label: 'Kitchen details',
        detail: hasDetails
          ? 'Tagline, description and area are filled in'
          : 'Add your tagline, description and area',
        tone: tone(hasDetails, 'warn'),
        required: false,
        href: '/cook/kitchen/edit',
      },
      {
        key: 'cover',
        label: 'Cover photo',
        detail: kitchen.imageUrl
          ? `Cover set${kitchen.galleryUrls.length > 0 ? ` · ${kitchen.galleryUrls.length} more photo${kitchen.galleryUrls.length === 1 ? '' : 's'}` : ''}`
          : 'Kitchens with a photo get opened far more often',
        tone: tone(Boolean(kitchen.imageUrl), 'warn'),
        required: false,
        href: '/cook/kitchen/photos',
      },
      {
        key: 'hours',
        label: 'Opening hours',
        detail: hoursSet
          ? 'Your week is set'
          : 'Still on the default week — confirm when you take orders',
        tone: tone(hoursSet, 'warn'),
        required: false,
        href: '/cook/kitchen/hours',
      },
      {
        key: 'delivery',
        label: 'Delivery',
        detail: hasDelivery
          ? `${kitchen.deliveryAreas.length} area${kitchen.deliveryAreas.length === 1 ? '' : 's'} · ${kitchen.deliveryEta}`
          : 'Add the areas you deliver to and how long it takes',
        tone: tone(hasDelivery, 'warn'),
        required: false,
        href: '/cook/kitchen/delivery',
      },
    ],
  }
}

function menuSection(snapshot: AccountSnapshot): AccountSection {
  const { dishCount, availableDishCount, unavailable } = snapshot

  if (unavailable.menu) {
    return {
      key: 'menu',
      title: 'Menu',
      checks: [
        {
          key: 'dishes',
          label: 'Dishes',
          detail: 'We couldn’t read your menu just now',
          tone: 'unknown',
          required: true,
          href: '/cook/menu/dishes',
        },
      ],
    }
  }

  return {
    key: 'menu',
    title: 'Menu',
    checks: [
      {
        key: 'dishes',
        label: 'Dishes on your menu',
        detail:
          dishCount > 0
            ? `${dishCount} dish${dishCount === 1 ? '' : 'es'}`
            : 'Add at least one dish before you go live',
        tone: tone(dishCount > 0, 'error'),
        required: true,
        href: '/cook/menu/dishes',
      },
      {
        key: 'availability',
        label: 'Available today',
        detail:
          dishCount === 0
            ? 'Nothing to mark available yet'
            : availableDishCount > 0
              ? `${availableDishCount} of ${dishCount} ready to order`
              : 'Every dish is marked sold out',
        tone:
          dishCount === 0 ? 'unknown' : tone(availableDishCount > 0, 'warn'),
        required: false,
        href: '/cook/menu/availability',
      },
    ],
  }
}

function standingSection(
  snapshot: AccountSnapshot,
  kitchen: Kitchen,
): AccountSection {
  const { reviewCount, unansweredReviewCount, unavailable } = snapshot
  const lowRated =
    kitchen.ratingCount >= 3 && kitchen.rating > 0 && kitchen.rating < 3.5

  const checks: AccountCheck[] = [
    {
      key: 'rating',
      label: 'Rating',
      detail:
        kitchen.ratingCount > 0
          ? `${kitchen.rating.toFixed(1)} from ${kitchen.ratingCount} review${kitchen.ratingCount === 1 ? '' : 's'}`
          : 'No reviews yet',
      tone: kitchen.ratingCount === 0 ? 'unknown' : tone(!lowRated, 'warn'),
      required: false,
      href: '/cook/reviews',
    },
  ]

  if (unavailable.reviews) {
    checks.push({
      key: 'replies',
      label: 'Replies',
      detail: 'We couldn’t read your reviews just now',
      tone: 'unknown',
      required: false,
      href: '/cook/reviews/all',
    })
  } else {
    checks.push({
      key: 'replies',
      label: 'Replies',
      detail:
        reviewCount === 0
          ? 'Nothing waiting on you'
          : unansweredReviewCount > 0
            ? `${unansweredReviewCount} review${unansweredReviewCount === 1 ? '' : 's'} waiting for a reply`
            : 'Every review has a reply',
      tone: unansweredReviewCount > 0 ? 'warn' : 'ok',
      required: false,
      href: '/cook/reviews/all',
    })
  }

  checks.push({
    key: 'restrictions',
    label: 'Restrictions',
    detail: 'None on your account',
    tone: 'ok',
    required: false,
  })

  return { key: 'standing', title: 'Standing', checks }
}

/** Turn a snapshot into the sections the screen lists. */
export function buildAccountSections(
  snapshot: AccountSnapshot,
): AccountSection[] {
  const sections = [accountSection(snapshot)]
  if (snapshot.kitchen) {
    sections.push(
      kitchenSection(snapshot.kitchen, snapshot.hoursSet),
      menuSection(snapshot),
      standingSection(snapshot, snapshot.kitchen),
    )
  }
  return sections
}

export type AccountSummary = {
  standing: AccountStanding
  headline: string
  detail: string
  /** Checks that failed outright — required ones the kitchen can't trade without. */
  blocking: AccountCheck[]
  /** Checks worth fixing that don't stop orders. */
  warnings: AccountCheck[]
}

/** The headline verdict, derived from the worst check in the list. */
export function summarizeAccount(
  sections: AccountSection[],
  kitchen: Kitchen | null,
): AccountSummary {
  const checks = sections.flatMap((section) => section.checks)
  const blocking = checks.filter((check) => check.tone === 'error')
  const warnings = checks.filter(
    (check) => check.tone === 'warn' && check.key !== 'visibility',
  )
  const hidden = Boolean(kitchen) && !kitchen?.isPublished

  if (blocking.length > 0) {
    return {
      standing: 'blocked',
      headline: 'Needs fixing',
      detail:
        blocking.length === 1
          ? `${blocking[0].label} is stopping customers from ordering.`
          : `${blocking.length} things are stopping customers from ordering.`,
      blocking,
      warnings,
    }
  }

  // A required check we couldn't read is not a pass — say so rather than
  // reporting a clean bill of health on half an answer.
  const unverified = checks.filter(
    (check) => check.required && check.tone === 'unknown',
  )
  if (unverified.length > 0) {
    return {
      standing: 'unknown',
      headline: 'Couldn’t finish the check',
      detail:
        'Part of your account didn’t load. Pull down to run the checks again.',
      blocking,
      warnings,
    }
  }

  if (hidden) {
    return {
      standing: 'hidden',
      headline: 'Hidden from customers',
      detail:
        'Your kitchen is set up but switched off. Turn visibility on to start taking orders.',
      blocking,
      warnings,
    }
  }

  if (warnings.length > 0) {
    return {
      standing: 'attention',
      headline: 'Live, with room to improve',
      detail:
        warnings.length === 1
          ? 'One thing is worth finishing.'
          : `${warnings.length} things are worth finishing.`,
      blocking,
      warnings,
    }
  }

  return {
    standing: 'live',
    headline: 'Everything looks good',
    detail: 'Your kitchen is live and nothing needs your attention.',
    blocking,
    warnings,
  }
}

/** Worst tone in a section — drives its summary pill. */
export function sectionTone(section: AccountSection): CheckTone {
  return section.checks.reduce<CheckTone>(
    (worst, check) =>
      TONE_RANK[check.tone] > TONE_RANK[worst] ? check.tone : worst,
    'ok',
  )
}

/** "Checked just now" / "Checked 5 min ago". */
export function formatCheckedAt(iso: string, now: number = Date.now()): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000)
  if (!Number.isFinite(minutes) || minutes < 1) return 'Checked just now'
  if (minutes < 60) return `Checked ${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Checked ${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `Checked ${days} day${days === 1 ? '' : 's'} ago`
}
