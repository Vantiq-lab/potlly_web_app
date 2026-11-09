import { createFileRoute } from '@tanstack/react-router'
import {
  CheckCircleIcon,
  HandbagIcon,
  MagnifyingGlassIcon,
  MoneyIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { ButtonLink } from '#/components/ui/Button'

const STEPS = [
  {
    icon: MagnifyingGlassIcon,
    title: 'Find a kitchen',
    body: 'Browse local food entrepreneurs in your city by dish or by kitchen.',
  },
  {
    icon: HandbagIcon,
    title: 'Send a request',
    body: 'Build a cart from one kitchen, choose delivery or pickup, now or later.',
  },
  {
    icon: CheckCircleIcon,
    title: 'The cook accepts',
    body: 'You get a ready time and any pickup or payment details.',
  },
  {
    icon: MoneyIcon,
    title: 'Pay the cook',
    body: 'Cash at the door or Interac e-Transfer. Potlly takes no card payments.',
  },
]

export const Route = createFileRoute('/_store/how-it-works')({
  component: () => (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="How Potlly works" />
      <ol className="grid gap-4 sm:grid-cols-2">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <li
            key={title}
            className="rounded-card border border-line bg-surface-raised p-5"
          >
            <span className="flex size-10 items-center justify-center rounded-tile bg-brand-soft text-brand">
              <Icon size={20} />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold tracking-tight text-fg">
              {i + 1}. {title}
            </h2>
            <p className="mt-1 text-sm text-fg-muted">{body}</p>
          </li>
        ))}
      </ol>
      <ButtonLink to="/" className="mt-8 rounded-full px-6">
        Start browsing
      </ButtonLink>
    </div>
  ),
})
