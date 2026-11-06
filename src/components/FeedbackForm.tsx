import { useState } from 'react'
import { CheckCircleIcon } from '@phosphor-icons/react'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import { ChoiceGroup, TextArea } from './ui/Field'

/** TODO(data): rpc submit_feedback (feedback table is write-only for clients). */
export function FeedbackForm() {
  const [kind, setKind] = useState<'idea' | 'problem' | 'other'>('idea')
  const [sent, setSent] = useState(false)

  if (sent) {
    return (
      <Card className="flex flex-col items-start gap-2 p-6">
        <CheckCircleIcon size={28} weight="fill" className="text-positive" />
        <h2 className="font-semibold text-fg">Thanks, we read every message</h2>
        <p className="text-sm text-fg-muted">
          If you left contact details, we may follow up.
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

  return (
    <Card className="p-5">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          setSent(true)
        }}
      >
        <ChoiceGroup
          label="What's it about?"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'idea', label: 'An idea' },
            { value: 'problem', label: 'Something broke' },
            { value: 'other', label: 'Something else' },
          ]}
        />
        <TextArea
          label="Your message"
          required
          rows={5}
          hint="Include the page you were on if something went wrong."
        />
        <Button type="submit" className="self-start">
          Send feedback
        </Button>
      </form>
    </Card>
  )
}
