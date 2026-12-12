import { useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { CheckCircleIcon } from '@phosphor-icons/react'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import { ChoiceGroup, TextArea } from './ui/Field'
import { FormError } from './ui/FormError'
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_MIN_LENGTH,
  submitFeedback,
} from '#/lib/profile-client'
import type { FeedbackCategory } from '#/lib/profile-client'
import { useSession } from '#/lib/useSession'

/**
 * Feedback to the Potlly team through `submit_feedback` (the table is
 * write-only for clients). The server needs a signed-in user, works out
 * whether they cook, and limits each account to 10 messages a day.
 */
export function FeedbackForm() {
  const session = useSession()
  const location = useLocation()
  const [category, setCategory] = useState<FeedbackCategory>('idea')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  if (!session) {
    return (
      <Card className="p-6">
        <p className="text-sm text-fg">Sign in to send us feedback.</p>
        <Link
          to="/sign-in"
          search={{ redirect: location.href }}
          className="mt-3 inline-block text-sm font-medium text-brand"
        >
          Sign in
        </Link>
      </Card>
    )
  }

  if (sent) {
    return (
      <Card className="flex flex-col items-start gap-2 p-6">
        <CheckCircleIcon size={28} weight="fill" className="text-positive" />
        <h2 className="font-semibold text-fg">Thanks, we read every message</h2>
        <p className="text-sm text-fg-muted">
          We may follow up by email if we have a question.
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="mt-2"
          onClick={() => setSent(false)}
        >
          Send another
        </Button>
      </Card>
    )
  }

  const length = message.trim().length

  return (
    <Card className="p-5">
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError(null)
          try {
            await submitFeedback({ category, message })
            setMessage('')
            setSent(true)
          } catch (err) {
            setError(
              err instanceof Error ? err.message : 'Could not send feedback.',
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        <ChoiceGroup
          label="What's it about?"
          value={category}
          onChange={setCategory}
          options={FEEDBACK_CATEGORIES}
        />
        <TextArea
          label="Your message"
          required
          rows={5}
          maxLength={FEEDBACK_MAX_LENGTH}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          hint={`Include the page you were on if something went wrong. ${length}/${FEEDBACK_MAX_LENGTH}`}
        />
        <FormError message={error} />
        <Button
          type="submit"
          className="self-start"
          disabled={busy || length < FEEDBACK_MIN_LENGTH}
        >
          {busy ? 'Sending...' : 'Send feedback'}
        </Button>
      </form>
    </Card>
  )
}
