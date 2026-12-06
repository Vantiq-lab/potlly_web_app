import { useState } from 'react'
import {
  Link,
  createFileRoute,
  notFound,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import { ArrowRightIcon, StorefrontIcon } from '@phosphor-icons/react'
import { parsePhoneNumberFromString } from 'libphonenumber-js'
import { toast } from 'sonner'
import { Card } from '#/components/ui/Card'
import { Badge } from '#/components/ui/Badge'
import { Button, ButtonLink } from '#/components/ui/Button'
import { ChoiceGroup, TextField } from '#/components/ui/Field'
import { FormError } from '#/components/ui/FormError'
import { Modal } from '#/components/ui/Modal'
import { Rating } from '#/components/domain'
import { RequestSummary } from '#/components/requests/RequestParts'
import type { CustomQuote, CustomRequest } from '#/lib/custom-requests'
import { fetchMyCustomRequest } from '#/lib/custom-requests-server'
import {
  acceptCustomQuote,
  cancelCustomRequest,
  reportCustomContent,
  useLiveCustomQuotes,
} from '#/lib/custom-requests-client'
import { formatPrice } from '#/lib/format'
import { requireSession } from '#/lib/session'
import { useSession } from '#/lib/useSession'

export const Route = createFileRoute('/_store/requests/$id')({
  beforeLoad: ({ context, location }) =>
    requireSession(context.session, location.href),
  loader: async ({ params }) => {
    const data = await fetchMyCustomRequest({ data: params.id })
    if (!data) throw notFound()
    return data
  },
  head: () => ({ meta: [{ title: 'Your request | Potlly' }] }),
  component: RequestPage,
})

/** Mirrors mobile (customer)/requests/[id].tsx. */
function RequestPage() {
  const { request, quotes } = Route.useLoaderData()
  const session = useSession()
  useLiveCustomQuotes(session?.userId)
  const [accepting, setAccepting] = useState<CustomQuote | null>(null)
  const [cancelling, setCancelling] = useState(false)

  const live = quotes.filter(
    (q) => q.status === 'sent' || q.status === 'accepted',
  )
  const declined = quotes.filter((q) => q.status === 'declined')

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link
        to="/requests"
        className="self-start text-sm font-medium text-fg-muted hover:text-fg"
      >
        All requests
      </Link>
      <RequestSummary
        request={request}
        extra={
          <>
            {request.kitchenName
              ? `Sent to ${request.kitchenName}`
              : `Open to cooks in ${request.city}`}
            {request.status === 'open'
              ? ` · Seen by ${request.viewCount} ${request.viewCount === 1 ? 'cook' : 'cooks'}`
              : ''}
          </>
        }
      />

      {request.status === 'booked' && request.orderId ? (
        <ButtonLink
          to="/orders/$id"
          params={{ id: request.orderId }}
          className="self-start"
          icon={<ArrowRightIcon size={16} />}
        >
          View your order
        </ButtonLink>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-semibold text-fg">Quotes</h2>
        {live.length === 0 ? (
          <Card className="p-5 text-sm text-fg-muted">
            {request.status === 'open'
              ? request.kitchenName
                ? `${request.kitchenName} has been told about your request. Their quote shows up here as soon as they send it.`
                : `Cooks in ${request.city} have been told about your request. Quotes show up here as soon as they're sent.`
              : 'No quotes on this request.'}
          </Card>
        ) : (
          live.map((quote) => (
            <QuoteCard
              key={quote.id}
              quote={quote}
              request={request}
              onAccept={() => setAccepting(quote)}
            />
          ))
        )}
        {declined.map((quote) => (
          <p key={quote.id} className="text-sm text-fg-muted">
            {quote.kitchenName} can't take this one
            {quote.message ? `: "${quote.message}"` : '.'}
          </p>
        ))}
      </section>

      {request.status === 'open' ? (
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => setCancelling(true)}
        >
          Cancel request
        </Button>
      ) : null}

      <AcceptDialog quote={accepting} onClose={() => setAccepting(null)} />
      <CancelDialog
        requestId={request.id}
        open={cancelling}
        onClose={() => setCancelling(false)}
      />
    </div>
  )
}

function QuoteCard({
  quote,
  request,
  onAccept,
}: {
  quote: CustomQuote
  request: CustomRequest
  onAccept: () => void
}) {
  const accepted = quote.status === 'accepted'
  const [reported, setReported] = useState(false)

  async function report() {
    try {
      await reportCustomContent({
        targetType: 'custom_quote',
        targetId: quote.id,
        kitchenId: quote.kitchenId,
        snapshot: { message: quote.message, price: quote.price },
      })
      setReported(true)
      toast.success('Reported. Thanks for letting us know.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not report it')
    }
  }

  return (
    <Card
      className={
        accepted
          ? 'flex flex-col gap-3 p-5 ring-1 ring-positive'
          : 'flex flex-col gap-3 p-5'
      }
    >
      <div className="flex items-start gap-3">
        <Link
          to="/kitchen/$id"
          params={{ id: quote.kitchenId }}
          className="flex min-w-0 flex-1 items-center gap-3 hover:text-brand"
        >
          {quote.kitchenImageUrl ? (
            <img
              src={quote.kitchenImageUrl}
              alt=""
              className="size-11 shrink-0 rounded-tile object-cover"
            />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-tile bg-surface-sunken text-fg-muted">
              <StorefrontIcon size={18} />
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              {quote.kitchenName}
            </span>
            {quote.kitchenRatingCount > 0 ? (
              <Rating
                value={quote.kitchenRating}
                count={quote.kitchenRatingCount}
              />
            ) : (
              <span className="text-[13px] text-fg-muted">New kitchen</span>
            )}
          </span>
        </Link>
        <span className="font-display text-xl font-semibold text-fg tabular-nums">
          {quote.price != null ? formatPrice(quote.price) : ''}
        </span>
      </div>
      <p className="text-[13px] text-fg-muted">
        {quote.fulfillment === 'pickup'
          ? 'Pickup from the kitchen'
          : 'Delivered to you'}{' '}
        · all-in price
      </p>
      {quote.message ? (
        <p className="text-sm whitespace-pre-line text-fg">{quote.message}</p>
      ) : null}
      {accepted ? (
        <Badge tone="positive" className="self-start">
          Booked
        </Badge>
      ) : request.status === 'open' && !quote.kitchenIsPublished ? (
        <p className="text-[13px] text-fg-muted">
          {quote.kitchenName} isn't taking orders right now, so this quote can't
          be booked.
        </p>
      ) : request.status === 'open' ? (
        <div className="flex items-center gap-3">
          <Button onClick={onAccept}>
            Accept {quote.price != null ? formatPrice(quote.price) : ''}
          </Button>
          <button
            type="button"
            disabled={reported}
            onClick={() => void report()}
            className="text-[13px] text-fg-muted hover:text-fg disabled:opacity-60"
          >
            {reported ? 'Reported' : 'Report'}
          </button>
        </div>
      ) : null}
    </Card>
  )
}

const PHONE_COUNTRY = 'CA'

/** Checkout's remembered details (checkout.tsx, `potlly.checkoutDetails`), to prefill. */
function savedContact(): {
  customerName?: string
  customerPhone?: string
  deliveryAddress?: string
} {
  try {
    const raw = window.localStorage.getItem('potlly.checkoutDetails')
    return raw ? (JSON.parse(raw) as Record<string, string>) : {}
  } catch {
    return {}
  }
}

function AcceptDialog({
  quote,
  onClose,
}: {
  quote: CustomQuote | null
  onClose: () => void
}) {
  return (
    <Modal
      open={quote !== null}
      onClose={onClose}
      title="Book this quote"
      description={
        quote
          ? `${quote.kitchenName} · ${quote.price != null ? formatPrice(quote.price) : ''} all-in. Your details are shared only with them. You pay the cook directly, as with any Potlly order.`
          : undefined
      }
    >
      {quote ? <AcceptForm key={quote.id} quote={quote} /> : null}
    </Modal>
  )
}

/** Contact and payment, then book: `accept_custom_quote` inserts a normal order. */
function AcceptForm({ quote }: { quote: CustomQuote }) {
  const session = useSession()
  const navigate = useNavigate()
  const router = useRouter()
  const [saved] = useState(savedContact)
  const [name, setName] = useState(
    saved.customerName || session?.fullName || '',
  )
  const [phone, setPhone] = useState(saved.customerPhone ?? '')
  const [address, setAddress] = useState(saved.deliveryAddress ?? '')
  const [payment, setPayment] = useState<'cash' | 'etransfer'>('cash')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const delivery = quote.fulfillment === 'delivery'
  const parsed = parsePhoneNumberFromString(phone, PHONE_COUNTRY)

  async function onBook() {
    if (!name.trim()) return setError('Add your name')
    if (!parsed?.isValid()) return setError('Add a valid phone number')
    if (delivery && !address.trim()) return setError('Add the delivery address')
    setBusy(true)
    setError(null)
    try {
      const orderId = await acceptCustomQuote(quote.id, {
        name,
        phone: parsed.number,
        address: delivery ? address : '',
        paymentMethod: payment,
      })
      toast.success(`Booked with ${quote.kitchenName}`)
      await router.invalidate()
      await navigate({ to: '/orders/$id', params: { id: orderId } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not book the quote')
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label="Your name"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Phone"
        type="tel"
        autoComplete="tel"
        placeholder="(416) 555-0100"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      {delivery ? (
        <TextField
          label="Delivery address"
          autoComplete="street-address"
          placeholder="123 Main St, Unit 4"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
      ) : null}
      <ChoiceGroup
        label="Payment"
        value={payment}
        onChange={setPayment}
        options={[
          { value: 'cash', label: 'Cash' },
          {
            value: 'etransfer',
            label: 'Interac e-Transfer',
            disabled: !quote.kitchenAcceptsEtransfer,
            description: quote.kitchenAcceptsEtransfer
              ? undefined
              : 'This kitchen takes cash only',
          },
        ]}
      />
      <FormError message={error} />
      <Button disabled={busy} onClick={() => void onBook()}>
        {busy ? 'Booking...' : 'Book now'}
      </Button>
    </div>
  )
}

function CancelDialog({
  requestId,
  open,
  onClose,
}: {
  requestId: string
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await cancelCustomRequest(requestId)
      toast.success('Request cancelled')
      onClose()
      await router.invalidate()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel it')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cancel this request?"
      description="Cooks will no longer see it, and open quotes close."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Keep it
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => void confirm()}
          >
            {busy ? 'Cancelling...' : 'Cancel request'}
          </Button>
        </>
      }
    >
      <FormError message={error} />
    </Modal>
  )
}
