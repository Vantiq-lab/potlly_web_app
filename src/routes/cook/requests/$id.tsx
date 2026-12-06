import { useEffect, useState } from 'react'
import {
  Link,
  createFileRoute,
  getRouteApi,
  notFound,
  useRouter,
} from '@tanstack/react-router'
import { ArrowRightIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Card } from '#/components/ui/Card'
import { Button, ButtonLink } from '#/components/ui/Button'
import { ChoiceGroup, TextArea, TextField } from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { Modal } from '#/components/ui/Modal'
import { RequestSummary } from '#/components/requests/RequestParts'
import type { KitchenRequest } from '#/lib/custom-requests'
import { fetchKitchenRequest } from '#/lib/custom-requests-server'
import {
  declineCustomRequest,
  markCustomRequestViewed,
  reportCustomContent,
  sendCustomQuote,
  useReloadOnFocus,
  withdrawCustomQuote,
} from '#/lib/custom-requests-client'
import {
  centsFromInput,
  formatPrice,
  priceInputFromCents,
  sanitizePriceInput,
} from '#/lib/format'

export const Route = createFileRoute('/cook/requests/$id')({
  loader: async ({ params }) => {
    const request = await fetchKitchenRequest({ data: params.id })
    if (!request) throw notFound()
    return request
  },
  head: () => ({ meta: [{ title: 'Custom request | Potlly' }] }),
  notFoundComponent: () => (
    <Card className="max-w-3xl p-6">
      <p className="text-sm font-medium text-fg">Request not found</p>
      <p className="mt-1 text-sm text-fg-muted">
        It may have been booked by another cook or cancelled.
      </p>
    </Card>
  ),
  component: CookRequestPage,
})

const cookRoute = getRouteApi('/cook')

type Panel = 'quote' | 'decline' | null

/** Mirrors mobile cook/requests/[id].tsx. */
function CookRequestPage() {
  const request = Route.useLoaderData()
  const router = useRouter()
  useReloadOnFocus()

  // Opening it is what the customer's "seen by N cooks" counts, and it clears
  // the sidebar dot. Re-run loaders once so the badge updates.
  const { id, viewed } = request
  useEffect(() => {
    if (viewed) return
    void markCustomRequestViewed(id).then(() => router.invalidate())
  }, [id, viewed, router])

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link
        to="/cook/requests"
        className="self-start text-sm font-medium text-fg-muted hover:text-fg"
      >
        All requests
      </Link>
      <RequestSummary
        request={request}
        extra={
          request.isDirect
            ? 'Sent to your kitchen'
            : `Open request to cooks in ${request.city}. Other cooks may quote too.`
        }
      />
      <QuoteSection key={request.quoteId ?? 'none'} request={request} />
    </div>
  )
}

function QuoteSection({ request }: { request: KitchenRequest }) {
  const router = useRouter()
  const { kitchen } = cookRoute.useLoaderData()
  const canQuote = request.status === 'open'
  const quoted = request.quoteStatus === 'sent'
  const fulfillmentChoices = (['delivery', 'pickup'] as const).filter(
    (f) =>
      (request.fulfillment === 'either' || request.fulfillment === f) &&
      (f === 'delivery'
        ? (kitchen?.offersDelivery ?? true)
        : (kitchen?.offersPickup ?? true)),
  )

  const [panel, setPanel] = useState<Panel>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [withdrawing, setWithdrawing] = useState(false)
  const [reported, setReported] = useState(false)
  const [price, setPrice] = useState(
    request.quotePrice != null ? priceInputFromCents(request.quotePrice) : '',
  )
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup' | null>(
    request.quoteFulfillment ?? fulfillmentChoices.at(0) ?? null,
  )
  const [message, setMessage] = useState(request.quoteMessage)
  const [reason, setReason] = useState('')

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true)
    setError(null)
    try {
      await action()
      toast.success(success)
      setPanel(null)
      setWithdrawing(false)
      await router.invalidate()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  function onSendQuote() {
    const cents = centsFromInput(price)
    if (!cents || cents < 100) return setError('Enter your total price')
    if (!fulfillment) return setError('Choose delivery or pickup')
    void run(
      () => sendCustomQuote(request.id, { price: cents, fulfillment, message }),
      quoted
        ? 'Quote updated. The customer has been told.'
        : 'Quote sent. The customer has been told.',
    )
  }

  async function report() {
    try {
      await reportCustomContent({
        targetType: 'custom_request',
        targetId: request.id,
        kitchenId: kitchen?.id ?? null,
        snapshot: { dishes: request.dishes, notes: request.notes },
      })
      setReported(true)
      toast.success('Reported. Thanks for letting us know.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not report it')
    }
  }

  return (
    <>
      {request.quoteStatus === 'accepted' && request.orderId ? (
        <Card className="flex flex-col gap-3 p-5 ring-1 ring-positive">
          <p className="text-sm font-semibold text-positive">
            Booked. The customer accepted your{' '}
            {formatPrice(request.quotePrice ?? 0)} quote.
          </p>
          <ButtonLink
            to="/cook/orders/$id"
            params={{ id: request.orderId }}
            className="self-start"
            icon={<ArrowRightIcon size={16} />}
          >
            Open the order
          </ButtonLink>
        </Card>
      ) : request.status === 'closed' ? (
        <p className="text-sm text-fg-muted">
          The customer booked another cook or closed this request.
        </p>
      ) : request.status !== 'open' ? (
        <p className="text-sm text-fg-muted">This request is no longer open.</p>
      ) : quoted ? (
        <Card className="flex flex-col gap-1.5 p-5">
          <p className="text-sm font-semibold text-fg">
            You quoted {formatPrice(request.quotePrice ?? 0)} ·{' '}
            {request.quoteFulfillment === 'pickup' ? 'pickup' : 'delivery'}
          </p>
          {request.quoteMessage ? (
            <p className="text-sm whitespace-pre-line text-fg-muted">
              {request.quoteMessage}
            </p>
          ) : null}
          <p className="text-[13px] text-fg-muted">
            Waiting for the customer. You'll be notified if they book you.
          </p>
        </Card>
      ) : request.quoteStatus === 'declined' ? (
        <p className="text-sm text-fg-muted">
          You said you can't take this one. You can still send a quote if that
          changes.
        </p>
      ) : null}

      {canQuote && panel === 'quote' ? (
        <Card className="flex flex-col gap-4 p-5">
          <TextField
            label="Your total price (CAD)"
            inputMode="decimal"
            placeholder="650"
            value={price}
            onChange={(e) => setPrice(sanitizePriceInput(e.target.value))}
            hint={`All-in: food${fulfillment === 'delivery' ? ' and delivery' : ''}. This becomes the order total if the customer books you.`}
          />
          {fulfillmentChoices.length > 0 ? (
            <ChoiceGroup
              label="Delivery or pickup"
              value={fulfillment ?? fulfillmentChoices[0]}
              onChange={setFulfillment}
              options={fulfillmentChoices.map((f) => ({
                value: f,
                label: f === 'delivery' ? "I'll deliver" : 'Customer picks up',
              }))}
            />
          ) : (
            <p className="text-sm text-negative">
              The customer wants {request.fulfillment}, which your kitchen
              doesn't offer. Turn it on in{' '}
              <Link
                to="/cook/kitchen/ordering"
                className="font-medium underline"
              >
                Kitchen profile › Ordering
              </Link>{' '}
              to quote.
            </p>
          )}
          <TextArea
            label="What's included"
            maxLength={1000}
            placeholder="Dishes, portions, trays, serving, setup"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <FormError message={error} />
          <div className="flex gap-2">
            <Button
              disabled={busy || fulfillmentChoices.length === 0}
              onClick={onSendQuote}
            >
              {busy ? 'Sending...' : quoted ? 'Update quote' : 'Send quote'}
            </Button>
            <Button variant="ghost" onClick={() => setPanel(null)}>
              Back
            </Button>
          </div>
        </Card>
      ) : canQuote && panel === 'decline' ? (
        <Card className="flex flex-col gap-4 p-5">
          <TextArea
            label="Let the customer know why (optional)"
            maxLength={1000}
            rows={3}
            placeholder="e.g. Fully booked that week, sorry!"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <FormError message={error} />
          <div className="flex gap-2">
            <Button
              disabled={busy}
              onClick={() =>
                void run(
                  () => declineCustomRequest(request.id, reason),
                  'The customer has been told',
                )
              }
            >
              {busy ? 'Sending...' : "Can't take it"}
            </Button>
            <Button variant="ghost" onClick={() => setPanel(null)}>
              Back
            </Button>
          </div>
        </Card>
      ) : canQuote ? (
        <div className="flex flex-col gap-3">
          <FormError message={error} />
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setError(null)
                setPanel('quote')
              }}
            >
              {quoted ? 'Edit your quote' : 'Send a quote'}
            </Button>
            {quoted ? (
              <Button variant="ghost" onClick={() => setWithdrawing(true)}>
                Withdraw quote
              </Button>
            ) : request.isDirect && request.quoteStatus !== 'declined' ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setError(null)
                  setPanel('decline')
                }}
              >
                Can't take this
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        disabled={reported}
        onClick={() => void report()}
        className="self-start text-[13px] text-fg-muted hover:text-fg disabled:opacity-60"
      >
        {reported ? 'Reported' : 'Report this request'}
      </button>

      <Modal
        open={withdrawing}
        onClose={() => setWithdrawing(false)}
        title="Withdraw your quote?"
        description="The customer won't be able to book it any more."
        footer={
          <>
            <Button variant="ghost" onClick={() => setWithdrawing(false)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() =>
                void run(
                  () => withdrawCustomQuote(request.id),
                  'Quote withdrawn',
                )
              }
            >
              {busy ? 'Withdrawing...' : 'Withdraw'}
            </Button>
          </>
        }
      >
        <FormError message={withdrawing ? error : null} />
      </Modal>
    </>
  )
}
