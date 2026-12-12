import {
  ChartLineUpIcon,
  ChatCircleTextIcon,
  ConfettiIcon,
  ForkKnifeIcon,
  GearSixIcon,
  HouseIcon,
  ListChecksIcon,
  QuestionIcon,
  ReceiptIcon,
  RankingIcon,
  StorefrontIcon,
  TagIcon,
  TicketIcon,
  TrophyIcon,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'

export interface NavItem {
  to: string
  label: string
  icon: Icon
  exact?: boolean
  /** Small count shown at the right edge (e.g. pending requests). */
  count?: number
  /** Draws attention without a number (design: orange dot on "Cards & Bank"). */
  dot?: boolean
}

export interface NavGroup {
  label?: string
  items: NavItem[]
}

/** Chef console navigation. Order follows the mobile cook tabs, then pushed screens. */
export const cookNav: NavGroup[] = [
  {
    items: [
      { to: '/cook', label: 'Home', icon: HouseIcon, exact: true },
      { to: '/cook/orders', label: 'Orders', icon: ReceiptIcon },
      { to: '/cook/requests', label: 'Custom requests', icon: ConfettiIcon },
      { to: '/cook/analytics', label: 'Analytics', icon: ChartLineUpIcon },
    ],
  },
  {
    label: 'Menu',
    items: [
      { to: '/cook/menu', label: 'Dishes', icon: ForkKnifeIcon, exact: true },
      { to: '/cook/menu/categories', label: 'Categories', icon: TagIcon },
      {
        to: '/cook/menu/availability',
        label: 'Availability',
        icon: ListChecksIcon,
      },
    ],
  },
  {
    label: 'Kitchen',
    items: [
      { to: '/cook/kitchen', label: 'Kitchen profile', icon: StorefrontIcon },
      { to: '/cook/promo-codes', label: 'Promo codes', icon: TicketIcon },
      { to: '/cook/reviews', label: 'Reviews', icon: ChatCircleTextIcon },
      { to: '/cook/challenge', label: 'Challenge', icon: TrophyIcon },
      { to: '/cook/leaderboard', label: 'Leaderboard', icon: RankingIcon },
    ],
  },
]

export const cookFooterNav: NavItem[] = [
  { to: '/cook/settings/help', label: 'Help center', icon: QuestionIcon },
  { to: '/cook/settings', label: 'Settings', icon: GearSixIcon },
]

/** Breadcrumb label for the current path: the longest matching nav entry. */
export function cookPageLabel(pathname: string): string {
  const all = [...cookNav.flatMap((g) => g.items), ...cookFooterNav]
  const matches = all
    .filter((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))
    .sort((a, b) => b.to.length - a.to.length)
  return matches.length ? matches[0].label : 'Home'
}
