import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { HelpList } from '#/components/HelpList'

export const Route = createFileRoute('/_store/help')({
  component: () => (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Help"
        description="Answers to common questions about ordering on Potlly."
      />
      <HelpList audience="customer" />
    </div>
  ),
})
