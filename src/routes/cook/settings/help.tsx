import { createFileRoute } from '@tanstack/react-router'
import { HelpList } from '#/components/HelpList'

export const Route = createFileRoute('/cook/settings/help')({
  component: () => <HelpList audience="cook" />,
})
