import { createFileRoute } from '@tanstack/react-router'
import { PlusIcon } from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card } from '#/components/ui/Card'
import { ButtonLink } from '#/components/ui/Button'
import { RequestListRow } from '#/components/requests/RequestParts'
import type { CustomRequest } from '#/lib/custom-requests'
import { fetchMyCustomRequests } from '#/lib/custom-requests-server'
import { useLiveCustomQuotes } from '#/lib/custom-requests-client'
import { requireSession } from '#/lib/session'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/_store/requests/')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: () => fetchMyCustomRequests(),
  head: () => ({ meta: [{ title: 'Custom requests | Potlly' }] }),
  component: MyRequests,
})

function detailFor(r: CustomRequest): string {
  const to = r.kitchenName
    ? `Sent to ${r.kitchenName}`
    : `Open to cooks in ${r.city}`
  if (r.status !== 'open') return to
  const quotes =
    r.quoteCount === 0
      ? 'No quotes yet'
      : `${r.quoteCount} ${r.quoteCount === 1 ? 'quote' : 'quotes'}`
  return `${to} · ${quotes}`
}

/** Mirrors mobile (customer)/requests/index.tsx. */
function MyRequests() {
  const requests = Route.useLoaderData()
  useLiveCustomQuotes(useSession()?.userId)
  const open = requests.filter((r) => r.status === 'open')
  const past = requests.filter((r) => r.status !== 'open')

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Custom requests"
        description="Hosting a gathering? Post what you need, and cooks send you quotes to compare."
        actions={
          <ButtonLink to="/requests/new" icon={<PlusIcon size={16} />}>
            New request
          </ButtonLink>
        }
      />
      {requests.length === 0 ? (
        <Card className="p-6 text-sm text-fg-muted">
          You haven't sent a custom request yet.
        </Card>
      ) : null}
      <RequestGroup title="Open" requests={open} />
      <RequestGroup title="Past" requests={past} />
    </div>
  )
}

function RequestGroup({
  title,
  requests,
}: {
  title: string
  requests: CustomRequest[]
}) {
  if (requests.length === 0) return null
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[15px] font-semibold text-fg">{title}</h2>
      <Card className="divide-y divide-line">
        {requests.map((r) => (
          <RequestListRow
            key={r.id}
            request={r}
            link={{ to: '/requests/$id', params: { id: r.id } }}
            detail={detailFor(r)}
          />
        ))}
      </Card>
    </section>
  )
}
