import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { useCart } from '#/lib/cart'

/** Asks before replacing a cart from one kitchen with a dish from another. */
export function CartSwitchDialog() {
  const { pendingSwitch, kitchenName, confirmSwitch, cancelSwitch } = useCart()

  return (
    <Modal
      open={!!pendingSwitch}
      onClose={cancelSwitch}
      title="Start a new cart?"
      description={`Your cart has dishes from ${kitchenName ?? 'another kitchen'}. You can order from one kitchen at a time.`}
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
        <span className="font-medium text-fg">
          {pendingSwitch?.dish.name}
          {pendingSwitch?.option ? ` · ${pendingSwitch.option.label}` : ''}
        </span>
        {pendingSwitch ? ` from ${pendingSwitch.kitchen.name}` : ''} will remove
        what's in your cart now.
      </p>
    </Modal>
  )
}
