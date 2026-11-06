import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { FeedbackForm } from '#/components/FeedbackForm'

export const Route = createFileRoute('/_store/feedback')({
  component: () => (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title="Send feedback"
        description="Tell us what's working and what isn't."
      />
      <FeedbackForm />
    </div>
  ),
})
