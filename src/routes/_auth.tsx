import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { Logo } from '#/components/shell/Logo'

export const Route = createFileRoute('/_auth')({
  component: AuthLayout,
})

function AuthLayout() {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden bg-promo p-12 text-white lg:flex lg:flex-col">
        <Link to="/" className="text-white">
          <span className="font-display text-xl font-semibold tracking-tight">
            Potlly
          </span>
        </Link>
        <div className="mt-auto max-w-md">
          <p className="font-display text-4xl leading-tight font-semibold tracking-tight">
            Food that tastes like home, cooked by your neighbours.
          </p>
          <p className="mt-4 text-white/70">
            Order from home kitchens across Canada, or open your own and start
            taking orders this week.
          </p>
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -right-32 size-[28rem] rounded-full bg-brand/40 blur-3xl"
        />
      </aside>
      <main className="flex flex-col px-4 py-8 sm:px-10">
        <Link to="/" className="lg:hidden">
          <Logo />
        </Link>
        <div className="mx-auto my-auto w-full max-w-sm py-10">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
