import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  BellIcon,
  CaretDownIcon,
  CookingPotIcon,
  HandbagIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  UserCircleIcon,
} from '@phosphor-icons/react'
import { Logo } from './Logo'
import { CartSwitchDialog } from '../store/CartSwitchDialog'
import ThemeToggle from '../ThemeToggle'
import { useCart } from '#/lib/cart'
import { useSession } from '#/lib/useSession'
import { DEFAULT_AREA, areaLabel } from '#/lib/catalog-constants'

/**
 * Customer storefront frame. Browsing works signed out; account pages gate themselves.
 */
export function StoreShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <StoreHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
        {children}
      </main>
      <StoreFooter />
      <CartSwitchDialog />
    </div>
  )
}

function StoreHeader() {
  const { count } = useCart()
  const session = useSession()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="Potlly home" className="shrink-0">
          <Logo />
        </Link>

        <Link
          to="/account"
          className="hidden h-9 items-center gap-1.5 rounded-control px-2.5 text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg md:inline-flex"
        >
          <MapPinIcon size={16} />
          {areaLabel(DEFAULT_AREA)}
          <CaretDownIcon size={12} />
        </Link>

        <form
          role="search"
          className="relative mx-auto hidden w-full max-w-md sm:block"
          onSubmit={(e) => {
            e.preventDefault()
            void navigate({ to: '/search', search: { q: query } })
          }}
        >
          <label htmlFor="store-search" className="sr-only">
            Search dishes and kitchens
          </label>
          <MagnifyingGlassIcon
            size={16}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-subtle"
          />
          <input
            id="store-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jollof, egusi, suya..."
            className="h-10 w-full rounded-full border border-line bg-surface-raised pr-4 pl-9 text-sm text-fg placeholder:text-fg-subtle focus:border-brand focus:outline-none"
          />
        </form>

        <nav
          aria-label="Account"
          className="ml-auto flex items-center gap-1 sm:ml-0"
        >
          <Link
            to="/search"
            aria-label="Search"
            className="flex size-9 items-center justify-center rounded-control text-fg-muted hover:bg-surface-hover sm:hidden"
          >
            <MagnifyingGlassIcon size={19} />
          </Link>
          <Link
            to="/orders"
            className="hidden h-9 items-center rounded-control px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg md:inline-flex"
            activeProps={{ className: '!text-fg' }}
          >
            Orders
          </Link>
          {session?.role === 'chef' ? (
            <Link
              to="/cook"
              className="hidden h-9 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg lg:inline-flex"
            >
              <CookingPotIcon size={16} />
              Kitchen console
            </Link>
          ) : null}
          {session ? (
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="flex size-9 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
            >
              <BellIcon size={19} />
            </Link>
          ) : null}
          <ThemeToggle />
          {session ? (
            <Link
              to="/account"
              aria-label="Account"
              className="flex size-9 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
            >
              <UserCircleIcon size={21} />
            </Link>
          ) : (
            <Link
              to="/sign-in"
              className="inline-flex h-9 items-center rounded-control px-3 text-sm font-medium text-fg transition-colors hover:bg-surface-hover"
            >
              Sign in
            </Link>
          )}
          <Link
            to="/cart"
            className="ml-1 inline-flex h-9 items-center gap-2 rounded-full bg-brand px-3.5 text-sm font-semibold text-on-brand transition-colors hover:bg-brand-strong"
          >
            <HandbagIcon size={17} weight="bold" />
            <span className="tabular-nums">{count}</span>
            <span className="sr-only">items in cart</span>
          </Link>
        </nav>
      </div>
    </header>
  )
}

function StoreFooter() {
  const links = [
    { to: '/how-it-works', label: 'How it works' },
    { to: '/about', label: 'About' },
    { to: '/help', label: 'Help' },
    { to: '/feedback', label: 'Send feedback' },
    { to: '/sign-up', label: 'Cook on Potlly' },
  ] as const
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="max-w-sm text-sm text-fg-muted">
            Home-cooked Nigerian and African food from kitchens near you. Pay
            the cook directly with cash or Interac e-Transfer.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-sm text-fg-muted hover:text-fg"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
