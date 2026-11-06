import { CaretDownIcon } from '@phosphor-icons/react'
import { Card } from './ui/Card'

const CUSTOMER = [
  [
    'How do I pay?',
    'You pay the kitchen directly, with cash at delivery or pickup, or by Interac e-Transfer if the kitchen accepts it. Potlly never takes card details.',
  ],
  [
    'When is my order confirmed?',
    'Your order is a request until the kitchen accepts it. You will see a ready time once it does.',
  ],
  [
    'Why is the delivery fee a range?',
    'Some kitchens charge by distance. The cook confirms the exact fee when accepting, and it stays inside the range you saw.',
  ],
  [
    'Can I cancel?',
    'Yes, from the order page, until the kitchen starts preparing it.',
  ],
] as const

const COOK = [
  [
    'How do I get paid?',
    'Customers pay you directly with cash or e-Transfer. Mark an order as paid once the money arrives.',
  ],
  [
    'What happens if I decline?',
    'The customer is told straight away. Declining does not cost points; cancelling an accepted order does.',
  ],
  [
    'How do fee ranges work?',
    'If you set a delivery fee range, enter the final fee when accepting. It must sit inside the range.',
  ],
  [
    'How are challenge points counted?',
    'Completed orders from real customers count, up to two per customer a week. Fast accepts, on-time orders and good reviews add more.',
  ],
] as const

export function HelpList({ audience }: { audience: 'customer' | 'cook' }) {
  const items = audience === 'cook' ? COOK : CUSTOMER
  return (
    <Card className="divide-y divide-line">
      {items.map(([q, a]) => (
        <details key={q} className="group px-5 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-medium text-fg">
            {q}
            <CaretDownIcon
              size={14}
              className="text-fg-muted transition-transform duration-300 group-open:rotate-180"
            />
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">{a}</p>
        </details>
      ))}
    </Card>
  )
}
