import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import {
  ArrowSquareOutIcon,
  BellIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ListIcon,
  MagnifyingGlassIcon,
  StorefrontIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Logo } from './Logo'
import { cookFooterNav, cookNav, cookPageLabel } from './cookNav'
import type { NavItem } from './cookNav'
import ThemeToggle from '../ThemeToggle'
import { IconButton } from '../ui/Button'
import { cx } from '#/lib/cx'
import { myKitchen } from '#/lib/mock'

/** Chef console frame (design: sidebar + breadcrumb top bar + scrolling content). */
export function CookShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => setDrawerOpen(false), [pathname])

  return (
    <div className="min-h-dvh bg-canvas lg:p-3">
      <div className="flex min-h-dvh overflow-clip bg-surface lg:min-h-[calc(100dvh-1.5rem)] lg:rounded-[1.25rem] lg:border lg:border-line">
        <aside className="hidden w-64 shrink-0 border-r border-line lg:sticky lg:top-3 lg:flex lg:h-[calc(100dvh-1.5rem)] lg:self-start print:hidden">
          <SidebarContent />
        </aside>

        {drawerOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-black/50"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="relative flex h-full w-72 max-w-[85vw] border-r border-line bg-surface">
              <SidebarContent onClose={() => setDrawerOpen(false)} />
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            pageLabel={cookPageLabel(pathname)}
            onMenu={() => setDrawerOpen(true)}
          />
          <main className="flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

function SidebarContent({ onClose }: { onClose?: () => void }) {
  return (
    <div className="flex w-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Link to="/cook" aria-label="Kitchen console home">
          <Logo />
        </Link>
        {onClose ? (
          <IconButton label="Close menu" onClick={onClose}>
            <XIcon size={18} />
          </IconButton>
        ) : (
          <Link
            to="/"
            title="Switch to storefront"
            aria-label="Switch to storefront"
            className="flex size-8 items-center justify-center rounded-control border border-line text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
          >
            <CaretLeftIcon size={14} />
          </Link>
        )}
      </div>

      <nav
        aria-label="Kitchen console"
        className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 pt-3 pb-4"
      >
        {cookNav.map((group, i) => (
          <div key={group.label ?? i} className="flex flex-col gap-0.5">
            {group.label ? (
              <p className="px-3 pb-1.5 text-[13px] font-medium text-fg-subtle">
                {group.label}
              </p>
            ) : null}
            {group.items.map((item) => (
              <NavLink key={item.to} item={item} />
            ))}
          </div>
        ))}

        <div className="mt-auto flex flex-col gap-0.5">
          {cookFooterNav.map((item) => (
            <NavLink key={item.to} item={item} exact />
          ))}
        </div>
      </nav>

      <div className="border-t border-line p-3">
        <Link
          to="/cook/kitchen"
          className="flex items-center gap-3 rounded-tile border border-line bg-surface-raised p-2.5 transition-colors hover:bg-surface-hover"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft font-display text-sm font-semibold text-brand">
            AO
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-fg">
              {myKitchen.name}
            </span>
            <span className="block truncate text-xs text-fg-muted">
              {myKitchen.chef}
            </span>
          </span>
          <CaretRightIcon size={14} className="text-fg-subtle" />
        </Link>
      </div>
    </div>
  )
}

function NavLink({ item, exact }: { item: NavItem; exact?: boolean }) {
  const Icon = item.icon
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: exact ?? item.exact ?? false }}
      className="group flex h-10 items-center gap-3 rounded-control px-3 text-[15px] text-fg-muted transition-colors duration-200 hover:bg-surface-hover hover:text-fg"
      activeProps={{
        className: '!bg-surface-hover !text-fg font-medium',
        'aria-current': 'page',
      }}
    >
      <Icon size={19} weight="regular" className="shrink-0" />
      <span className="flex-1 truncate">{item.label}</span>
      {item.count !== undefined ? (
        <span className="text-xs text-fg-subtle tabular-nums">
          {item.count}
        </span>
      ) : null}
      {item.dot ? (
        <span className="size-1.5 rounded-full bg-brand" aria-hidden />
      ) : null}
    </Link>
  )
}

function TopBar({
  pageLabel,
  onMenu,
}: {
  pageLabel: string
  onMenu: () => void
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 print:hidden items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <IconButton label="Open menu" onClick={onMenu} className="lg:hidden">
        <ListIcon size={20} />
      </IconButton>

      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-2 text-[15px]"
      >
        <span className="hidden items-center gap-2 text-fg-muted sm:flex">
          <StorefrontIcon size={18} />
          Kitchen
        </span>
        <CaretRightIcon size={12} className="hidden text-fg-subtle sm:block" />
        <span className="truncate font-medium text-fg">{pageLabel}</span>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <label className="relative hidden md:block">
          <span className="sr-only">Search orders and dishes</span>
          <MagnifyingGlassIcon
            size={16}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-subtle"
          />
          <input
            type="search"
            placeholder="Search orders, dishes..."
            className="h-9 w-64 rounded-control border border-line bg-surface-raised pr-12 pl-9 text-sm text-fg placeholder:text-fg-subtle focus:border-brand focus:outline-none xl:w-80"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-md border border-line px-1.5 py-0.5 font-sans text-[11px] text-fg-muted">
            ⌘K
          </kbd>
        </label>

        <span className="mx-1 hidden h-5 w-px bg-line md:block" aria-hidden />

        <Link
          to="/"
          className="hidden h-9 items-center gap-2 rounded-control px-2.5 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg sm:inline-flex"
        >
          <ArrowSquareOutIcon size={16} />
          Storefront
        </Link>
        <IconButton label="Notifications" className="relative">
          <BellIcon size={18} />
          <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-brand" />
        </IconButton>
        <ThemeToggle />
        <KitchenOpenSwitch />
      </div>
    </header>
  )
}

/** Primary action: open or close the kitchen for new orders (writes kitchens flags later). */
function KitchenOpenSwitch() {
  const [open, setOpen] = useState(myKitchen.isOpen)
  return (
    <button
      type="button"
      aria-pressed={open}
      onClick={() => setOpen((v) => !v)}
      className={cx(
        'inline-flex h-9 items-center gap-2 rounded-control px-3.5 text-sm font-semibold whitespace-nowrap transition-colors duration-200 active:scale-[0.98]',
        open
          ? 'bg-brand text-on-brand hover:bg-brand-strong'
          : 'border border-line bg-surface-raised text-fg hover:bg-surface-hover',
      )}
    >
      <span
        className={cx(
          'size-2 rounded-full',
          open ? 'bg-white' : 'bg-fg-subtle',
        )}
        aria-hidden
      />
      {open ? 'Open for orders' : 'Closed'}
    </button>
  )
}
