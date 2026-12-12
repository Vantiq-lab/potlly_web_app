import { useState } from 'react'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import {
  ArrowSquareOutIcon,
  CaretRightIcon,
  CircleIcon,
  ShareNetworkIcon,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button, ButtonLink } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Toggle } from '#/components/ui/Field'
import { KitchenCard } from '#/components/store/KitchenCard'
import { fetchMyDishes, fetchMyKitchen } from '#/lib/catalog-server'
import { updateKitchen } from '#/lib/kitchen-client'

export const Route = createFileRoute('/cook/kitchen/preview')({
  loader: async () => {
    const [kitchen, dishes] = await Promise.all([
      fetchMyKitchen(),
      fetchMyDishes(),
    ])
    return { kitchen, dishCount: dishes.length }
  },
  head: () => ({ meta: [{ title: 'Visibility | Potlly' }] }),
  component: Visibility,
})

/**
 * Go live or hide the kitchen, share it, and preview its card (mobile's
 * cook/kitchen/public). Publishing is the cook's call: the checklist is
 * advice, not a gate, as on mobile.
 */
function Visibility() {
  const { kitchen, dishCount } = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  // Optimistic, so the switch moves at once; the loader settles it.
  const [published, setPublished] = useState(kitchen?.isPublished ?? false)

  if (!kitchen) {
    return (
      <p className="text-sm text-fg-muted">
        We couldn't find a kitchen for this account.
      </p>
    )
  }
  const id = kitchen.id

  const checklist = [
    {
      label: 'Add a cover photo',
      done: Boolean(kitchen.imageUrl),
      to: '/cook/kitchen/photos',
    },
    {
      label: 'Write a tagline',
      done: kitchen.tagline.trim().length > 0,
      to: '/cook/kitchen',
    },
    {
      label: 'Describe your kitchen',
      done: kitchen.about.trim().length > 0,
      to: '/cook/kitchen',
    },
    {
      label: 'Set your area',
      done: kitchen.area.trim().length > 0,
      to: '/cook/kitchen',
    },
    {
      label: 'Add a contact number',
      done: kitchen.phoneE164.trim().length > 0,
      to: '/cook/kitchen',
    },
    { label: 'Add at least one dish', done: dishCount > 0, to: '/cook/menu' },
  ]
  const remaining = checklist.filter((item) => !item.done)

  async function onToggle(next: boolean) {
    if (busy) return
    setBusy(true)
    setPublished(next)
    try {
      await updateKitchen(id, { isPublished: next })
      toast.success(next ? 'Your kitchen is live' : 'Your kitchen is hidden')
      await router.invalidate()
    } catch (err) {
      setPublished(!next)
      toast.error(
        err instanceof Error ? err.message : 'Could not update visibility',
      )
    } finally {
      setBusy(false)
    }
  }

  async function onShare() {
    const url = `${window.location.origin}/kitchen/${encodeURIComponent(id)}`
    const text = [kitchen?.name.trim(), kitchen?.tagline.trim()]
      .filter(Boolean)
      .join('\n\n')
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: kitchen?.name, text, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success('Link copied')
      }
    } catch (err) {
      // Closing the share sheet is not an error.
      if (err instanceof DOMException && err.name === 'AbortError') return
      toast.error("Couldn't share your kitchen")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5">
        <Toggle
          label={published ? 'Live on Potlly' : 'Hidden from customers'}
          description={
            published
              ? 'Customers can find your kitchen and order. It can take a minute to show in search.'
              : "Turn this on when you're ready to take orders."
          }
          checked={published}
          onChange={(v) => void onToggle(v)}
        />
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-fg">Share your kitchen</h2>
          <p className="text-[13px] text-fg-muted">
            {published
              ? 'Send customers a link to your kitchen page.'
              : 'Publish your kitchen to share it.'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            disabled={!published}
            icon={<ShareNetworkIcon size={16} />}
            onClick={() => void onShare()}
          >
            Share
          </Button>
          {published ? (
            <ButtonLink
              to="/kitchen/$id"
              params={{ id }}
              variant="secondary"
              icon={<ArrowSquareOutIcon size={16} />}
            >
              Open page
            </ButtonLink>
          ) : null}
        </div>
      </Card>

      {remaining.length > 0 ? (
        <Card className="divide-y divide-line">
          <div className="px-5 py-3">
            <h2 className="text-sm font-semibold text-fg">
              Finish your profile
            </h2>
            <p className="text-[13px] text-fg-muted">
              Kitchens with these filled in get more orders.
            </p>
          </div>
          {remaining.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="flex items-center gap-3 px-5 py-3 text-sm text-fg hover:bg-surface-hover"
            >
              <CircleIcon size={18} className="shrink-0 text-fg-subtle" />
              <span className="flex-1">{item.label}</span>
              <CaretRightIcon size={14} className="text-fg-subtle" />
            </Link>
          ))}
        </Card>
      ) : null}

      <div>
        <h2 className="mb-2 text-xs font-semibold tracking-wide text-fg-muted uppercase">
          Preview: what customers see
        </h2>
        <div className="max-w-sm">
          <KitchenCard kitchen={{ ...kitchen, isPublished: published }} />
        </div>
      </div>
    </div>
  )
}
