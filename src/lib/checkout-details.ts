import type { Fulfillment, PaymentMethod } from './ordering'

/**
 * Checkout details remembered between orders on this browser, like mobile's
 * cart-store `details`. There is no profile column for a phone or address, so
 * the account page edits the same saved copy checkout fills in.
 */
const DETAILS_KEY = 'potlly.checkoutDetails'

export interface CheckoutDetails {
  fulfillment: Fulfillment
  deliveryAddress: string
  customerName: string
  customerPhone: string
  paymentMethod: PaymentMethod
}

export function readCheckoutDetails(): Partial<CheckoutDetails> {
  try {
    const raw = window.localStorage.getItem(DETAILS_KEY)
    return raw ? (JSON.parse(raw) as Partial<CheckoutDetails>) : {}
  } catch {
    return {}
  }
}

/** Merge into the saved details. Not critical: a failure just means a blank form next time. */
export function saveCheckoutDetails(details: Partial<CheckoutDetails>) {
  try {
    window.localStorage.setItem(
      DETAILS_KEY,
      JSON.stringify({ ...readCheckoutDetails(), ...details }),
    )
  } catch {
    // Storage blocked.
  }
}
