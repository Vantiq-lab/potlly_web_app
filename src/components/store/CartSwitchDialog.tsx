import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { useCart } from '#/lib/cart'
import { kitchenById } from '#/lib/mock'

/** Asks before replacing a cart from one kitchen with a dish from another. */
export function CartSwitchDialog() {
  const { pendingSwitch, kitchenId, confirmSwitch, cancelSwitch } = useCart()
  const current = kitchenId ? kitchenById(kitchenId) : undefined
  const next = pendingSwitch
    ? kitchenById(pendingSwitch.dish.kitchenId)
    : undefined

  return (
    <Modal
      open={!!pendingSwitch}
      onClose={cancelSwitch}
      title="Start a new cart?"
      description={`Your cart has dishes from ${current?.name ?? 'another kitchen'}. You can order from one kitchen at a time.`}
      footer={
        <>
          <Button variant="secondary" onClick={cancelSwitch}>
            Keep current cart
          </Button>
          <Button onClick={confirmSwitch}>Clear and add</Button>
        </>
      }
    >
      <p className="text-sm text-fg-muted">
        Adding{' '}
        <span className="font-medium text-fg">{pendingSwitch?.dish.name}</span>
        {next ? ` from ${next.name}` : ''} will remove what's in your cart now.
      </p>
    </Modal>
  )
}
