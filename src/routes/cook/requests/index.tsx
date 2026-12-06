import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { RequestListRow } from '#/components/requests/RequestParts'
import type { KitchenRequest } from '#/lib/custom-requests'
import { fetchKitchenRequests } from '#/lib/custom-requests-server'
import { useReloadOnFocus } from '#/lib/custom-requests-client'
import { formatPrice } from '#/lib/format'

export const Route = createFileRoute('/cook/requests/')({
  loader: () => fetchKitchenRequests(),
  head: () => ({ meta: [{ title: 'Custom requests | Potlly' }] }),
  component: KitchenRequests,
})

function detailFor(r: KitchenRequest): string {
  if (r.quoteStatus === 'sent' && r.quotePrice != null)
    return `You quoted ${formatPrice(r.quotePrice)}`
  if (r.quoteStatus === 'accepted') return 'Booked with you'
  if (r.quoteStatus === 'declined') return "You said you can't take it"
  return r.isDirect ? 'Sent to your kitchen' : `Open to cooks in ${r.city}`
}

/**
 * Mirrors the "Custom" segment of mobile's cook Orders tab: requests sent to
 * this kitchen, or open in a city it serves. Open ones soonest first, the rest
 * newest first.
 */
function KitchenRequests() {
  const requests = Route.useLoaderData()
  useReloadOnFocus()
  const open = requests.filter((r) => r.status === 'open')
  const past = requests
    .filter((r) => r.status !== 'open')
    .sort((a, b) => Date.parse(b.eventAt) - Date.parse(a.eventAt))

  return (
    <>
      <PageHeader
        title="Custom requests"
        description="Customers planning a gathering ask for food here. Send a quote; if they book you, it becomes a normal order."
      />
      <div className="flex max-w-3xl flex-col gap-8">
        {requests.length === 0 ? (
          <Card className="p-6">
            <p className="text-sm font-medium text-fg">
              No custom requests yet
            </p>
            <p className="mt-1 text-sm text-fg-muted">
              When a customer near you asks for food for a gathering, it shows
              up here and you can send a quote.
            </p>
          </Card>
        ) : null}
        <RequestGroup title="Open" requests={open} />
        <RequestGroup title="Past" requests={past} />
      </div>
    </>
  )
}

function RequestGroup({
  title,
  requests,
}: {
  title: string
  requests: KitchenRequest[]
}) {
  if (requests.length === 0) return null
  return (
    <section>
      <h2 className="mb-3 text-[15px] font-semibold text-fg">{title}</h2>
      <Card className="divide-y divide-line">
        {requests.map((r) => (
          <RequestListRow
            key={r.id}
            request={r}
            link={{ to: '/cook/requests/$id', params: { id: r.id } }}
            detail={detailFor(r)}
            badge={r.isDirect && r.status === 'open' ? 'For you' : undefined}
            unseen={r.status === 'open' && !r.viewed && !r.quoteStatus}
          />
        ))}
      </Card>
    </section>
  )
}
