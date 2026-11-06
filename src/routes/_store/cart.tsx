import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '#/components/ui/PageHeader'
import { CartSummary } from '#/components/store/CartSummary'

export const Route = createFileRoute('/_store/cart')({
  component: () => (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Cart" />
      <CartSummary />
    </div>
  ),
})
