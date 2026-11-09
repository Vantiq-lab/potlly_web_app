import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { CartProvider } from '#/lib/cart'
import { fetchSession } from '#/lib/session'
import { ButtonLink } from '#/components/ui/Button'
import { Toaster } from '#/components/ui/Toaster'

import appCss from '../styles.css?url'
import markUrl from '#/assets/images/logo/mark.png'

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`

export const Route = createRootRoute({
  // Session for every route's beforeLoad and components (Route.useRouteContext).
  // Runs on the server for SSR, and as a server-function call on client navigation.
  beforeLoad: async () => ({ session: await fetchSession() }),
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Potlly | Nigerian and African food from local entrepreneurs',
      },
      {
        name: 'description',
        content:
          'Order Nigerian and African food from local food entrepreneurs in your city. Pay the kitchen with cash or Interac e-Transfer.',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      { rel: 'icon', type: 'image/png', href: markUrl },
      { rel: 'apple-touch-icon', href: markUrl },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="font-sans antialiased">
        <CartProvider>{children}</CartProvider>
        <Toaster />
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}

function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas px-4 text-center">
      <p className="font-display text-6xl font-semibold tracking-tight text-brand">
        404
      </p>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">
        This page isn't on the menu
      </h1>
      <p className="max-w-sm text-fg-muted">
        The kitchen or dish may have moved, or the link is mistyped.
      </p>
      <ButtonLink to="/" className="mt-3 rounded-full px-6">
        Back to Potlly
      </ButtonLink>
    </main>
  )
}
