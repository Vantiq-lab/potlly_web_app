import { createFileRoute } from '@tanstack/react-router'
import { FeedbackForm } from '#/components/FeedbackForm'

export const Route = createFileRoute('/cook/settings/feedback')({
  component: () => <FeedbackForm />,
})
