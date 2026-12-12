// Ported from HomeCookVenture/src/lib/ordering.ts. Only change: the Ionicons icon-name type is a plain string. Keep in sync with mobile.
/**
 * Order domain types, row mapping and status helpers.
 *
 * Orders are created and moved only through the security-definer functions in
 * the orders migration (`place_order`, `respond_to_order`, `advance_order`,
 * `cancel_order`, `set_order_paid`); clients just read them back. Money is CAD
 * cents. The customer side lives in `orders-store`, the kitchen side in
 * `kitchen-orders-store`.
 */

/** Mobile's Ionicons name; map to a Phosphor icon where rendered. */
type IoniconName = string

export type OrderStatus =
  | 'requested'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'declined'
  | 'cancelled'
export type Fulfillment = 'delivery' | 'pickup'
export type OrderTiming = 'asap' | 'scheduled'
export type PaymentMethod = 'cash' | 'etransfer'

export type OrderItem = {
  id: string
  /** Null once the dish has been deleted from the menu. */
  dishId: string | null
  name: string
  /** What was charged per unit, discount applied. */
  unitPrice: number
  quantity: number
  lineTotal: number
  /** Regular unit price when a discount applied at order time, else null. */
  listPrice: number | null
  /** The size chosen (`dishes.options` id), or null for a one-price dish. */
  optionId: string | null
  /** The size's label at order time ("Small Tray"); empty for a one-price dish. */
  optionLabel: string
}

export type Order = {
  id: string
  code: string
  kitchenId: string | null
  kitchenName: string
  status: OrderStatus
  fulfillment: Fulfillment
  timing: OrderTiming
  /** ISO — scheduled orders only. */
  scheduledFor: string | null
  /** ISO — when it will be ready now: the kitchen's promise, or its revised time after a delay. */
  readyBy: string | null
  /** ISO — the original promise set on accept. Points are scored against this one. */
  promisedReadyBy: string | null
  /** How many times the kitchen has pushed the ready time back (max 3). */
  delayCount: number
  /** Set when the order came from an accepted custom-request quote. */
  customRequestId: string | null
  customerName: string
  /** Empty once the customer's account has been deleted (contact details are redacted). */
  customerPhone: string
  deliveryAddress: string
  deliveryCity: string
  note: string
  subtotal: number
  deliveryFee: number
  /** Top of the range the order was quoted at; `null` for a fixed fee. */
  deliveryFeeMax: number | null
  /** Cents a promo code took off the food; 0 without one. `total` already has it off. */
  discount: number
  /** The promo code used, as stored on the order; empty without one. */
  promoCode: string
  total: number
  paymentMethod: PaymentMethod
  paidAt: string | null
  /** Revealed once accepted. */
  pickupAddress: string
  etransferEmail: string
  kitchenNote: string
  cancelledBy: 'customer' | 'kitchen' | null
  cancelReason: string
  createdAt: string
  respondedAt: string | null
  completedAt: string | null
  cancelledAt: string | null
  items: OrderItem[]
}

// --- rows ----------------------------------------------------------------

export type OrderItemRow = {
  id: string
  dish_id: string | null
  name: string
  unit_price: number
  quantity: number
  line_total: number
  list_price: number | null
  option_id?: string | null
  option_label?: string | null
}

export type OrderRow = {
  id: string
  code: string
  kitchen_id: string | null
  kitchen_name: string
  status: OrderStatus
  fulfillment: Fulfillment
  timing: OrderTiming
  scheduled_for: string | null
  ready_by: string | null
  revised_ready_by?: string | null
  delay_count?: number | null
  custom_request_id?: string | null
  customer_name: string
  customer_phone: string | null
  delivery_address: string | null
  delivery_city: string | null
  note: string | null
  subtotal: number
  delivery_fee: number
  delivery_fee_max: number | null
  discount?: number | null
  promo_code?: string | null
  total: number
  payment_method: PaymentMethod
  paid_at: string | null
  pickup_address: string | null
  etransfer_email: string | null
  kitchen_note: string | null
  cancelled_by: 'customer' | 'kitchen' | null
  cancel_reason: string | null
  created_at: string
  responded_at: string | null
  completed_at: string | null
  cancelled_at: string | null
  /** Absent on Realtime payloads, which carry the bare `orders` row. */
  order_items?: OrderItemRow[]
}

export const ORDER_COLUMNS =
  'id, code, kitchen_id, kitchen_name, status, fulfillment, timing, scheduled_for, ready_by, revised_ready_by, delay_count, custom_request_id, customer_name, customer_phone, delivery_address, delivery_city, note, subtotal, delivery_fee, delivery_fee_max, discount, promo_code, total, payment_method, paid_at, pickup_address, etransfer_email, kitchen_note, cancelled_by, cancel_reason, created_at, responded_at, completed_at, cancelled_at, order_items(id, dish_id, name, unit_price, quantity, line_total, list_price, option_id, option_label)'

export function rowToOrder(
  row: OrderRow,
  fallbackItems: OrderItem[] = [],
): Order {
  return {
    id: row.id,
    code: row.code,
    kitchenId: row.kitchen_id,
    kitchenName: row.kitchen_name,
    status: row.status,
    fulfillment: row.fulfillment,
    timing: row.timing,
    scheduledFor: row.scheduled_for,
    readyBy: row.revised_ready_by ?? row.ready_by,
    promisedReadyBy: row.ready_by,
    delayCount: row.delay_count ?? 0,
    customRequestId: row.custom_request_id ?? null,
    customerName: row.customer_name,
    customerPhone: row.customer_phone ?? '',
    deliveryAddress: row.delivery_address ?? '',
    deliveryCity: row.delivery_city ?? '',
    note: row.note ?? '',
    subtotal: row.subtotal,
    deliveryFee: row.delivery_fee,
    deliveryFeeMax: row.delivery_fee_max,
    discount: row.discount ?? 0,
    promoCode: row.promo_code ?? '',
    total: row.total,
    paymentMethod: row.payment_method,
    paidAt: row.paid_at,
    pickupAddress: row.pickup_address ?? '',
    etransferEmail: row.etransfer_email ?? '',
    kitchenNote: row.kitchen_note ?? '',
    cancelledBy: row.cancelled_by,
    cancelReason: row.cancel_reason ?? '',
    createdAt: row.created_at,
    respondedAt: row.responded_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    items: row.order_items
      ? row.order_items.map((i) => ({
          id: i.id,
          dishId: i.dish_id,
          name: i.name,
          unitPrice: i.unit_price,
          quantity: i.quantity,
          lineTotal: i.line_total,
          listPrice: i.list_price ?? null,
          optionId: i.option_id ?? null,
          optionLabel: i.option_label ?? '',
        }))
      : fallbackItems,
  }
}

/** What the app sends to `place_order()`. */
export type OrderRequest = {
  kitchenId: string
  /** `optionId` is the chosen size; required for a dish with sizes. */
  items: { dishId: string; optionId: string | null; quantity: number }[]
  fulfillment: Fulfillment
  timing: OrderTiming
  scheduledFor?: Date
  deliveryAddress?: string
  deliveryCity?: string
  customerName: string
  customerPhone: string
  note?: string
  paymentMethod: PaymentMethod
  /** Checked again by `place_order`; omit for no code. */
  promoCode?: string
}

export function orderRequestToPayload(r: OrderRequest) {
  return {
    kitchen_id: r.kitchenId,
    items: r.items.map((i) => ({
      dish_id: i.dishId,
      option_id: i.optionId,
      quantity: i.quantity,
    })),
    fulfillment: r.fulfillment,
    timing: r.timing,
    scheduled_for:
      r.timing === 'scheduled' ? r.scheduledFor?.toISOString() : null,
    delivery_address: r.fulfillment === 'delivery' ? r.deliveryAddress : null,
    delivery_city: r.fulfillment === 'delivery' ? r.deliveryCity : null,
    customer_name: r.customerName,
    customer_phone: r.customerPhone,
    note: r.note ?? null,
    payment_method: r.paymentMethod,
    promo_code: r.promoCode ?? null,
  }
}

/** "Jollof Rice · Small Tray": the dish name with the size, when there is one. */
export function itemTitle(
  item: Pick<OrderItem, 'name' | 'optionLabel'>,
): string {
  return item.optionLabel ? `${item.name} · ${item.optionLabel}` : item.name
}

// --- status --------------------------------------------------------------

/**
 * The top of the delivery range while the fee is still an estimate, i.e. a
 * delivery order the kitchen hasn't answered yet. Once accepted, `deliveryFee`
 * is the real amount.
 */
export function quotedMax(
  order: Pick<
    Order,
    'status' | 'fulfillment' | 'deliveryFee' | 'deliveryFeeMax'
  >,
): number | null {
  return order.status === 'requested' &&
    order.fulfillment === 'delivery' &&
    order.deliveryFeeMax !== null &&
    order.deliveryFeeMax > order.deliveryFee
    ? order.deliveryFeeMax
    : null
}

export const OPEN_STATUSES: OrderStatus[] = [
  'requested',
  'accepted',
  'preparing',
  'ready',
]

export function isOpenOrder(order: Pick<Order, 'status'>): boolean {
  return OPEN_STATUSES.includes(order.status)
}

/** Matches `cancel_order()`: the customer can back out until cooking starts. */
export function customerCanCancel(order: Pick<Order, 'status'>): boolean {
  return order.status === 'requested' || order.status === 'accepted'
}

export function statusLabel(
  order: Pick<Order, 'status' | 'fulfillment'>,
): string {
  switch (order.status) {
    case 'requested':
      return 'Waiting for the kitchen'
    case 'accepted':
      return 'Accepted'
    case 'preparing':
      return 'Being prepared'
    case 'ready':
      return order.fulfillment === 'pickup'
        ? 'Ready for pickup'
        : 'Out for delivery'
    case 'completed':
      return 'Completed'
    case 'declined':
      return 'Declined'
    case 'cancelled':
      return 'Cancelled'
  }
}

export type StatusTone = 'pending' | 'active' | 'done' | 'ended'

export function statusTone(status: OrderStatus): StatusTone {
  if (status === 'requested') return 'pending'
  if (status === 'completed') return 'done'
  if (status === 'declined' || status === 'cancelled') return 'ended'
  return 'active'
}

/** The progress steps shown on an order, in order, for a given fulfillment. */
export function progressSteps(
  fulfillment: Fulfillment,
): { status: OrderStatus; label: string }[] {
  return [
    { status: 'requested', label: 'Requested' },
    { status: 'accepted', label: 'Accepted' },
    { status: 'preparing', label: 'Preparing' },
    {
      status: 'ready',
      label: fulfillment === 'pickup' ? 'Ready for pickup' : 'Out for delivery',
    },
    { status: 'completed', label: 'Completed' },
  ]
}

/** The kitchen's next forward step, as `advance_order()` allows, with its button copy. */
export function nextKitchenStep(
  order: Pick<Order, 'status' | 'fulfillment'>,
): { status: OrderStatus; label: string; icon: IoniconName } | null {
  switch (order.status) {
    case 'accepted':
      return {
        status: 'preparing',
        label: 'Start preparing',
        icon: 'flame-outline',
      }
    case 'preparing':
      return order.fulfillment === 'pickup'
        ? {
            status: 'ready',
            label: 'Ready for pickup',
            icon: 'bag-check-outline',
          }
        : {
            status: 'ready',
            label: 'Out for delivery',
            icon: 'bicycle-outline',
          }
    case 'ready':
      return {
        status: 'completed',
        label: 'Mark completed',
        icon: 'checkmark-done-outline',
      }
    default:
      return null
  }
}

export const PAYMENT_METHODS: {
  value: PaymentMethod
  label: string
  hint: string
}[] = [
  {
    value: 'cash',
    label: 'Cash',
    hint: 'Pay the cook in cash on delivery or pickup',
  },
  {
    value: 'etransfer',
    label: 'Interac e-Transfer',
    hint: 'The kitchen shares its e-Transfer email once it accepts',
  },
]

export function paymentLabel(method: PaymentMethod): string {
  return method === 'cash' ? 'Cash' : 'Interac e-Transfer'
}

/** The time an order is about, for list rows: the booked slot, else the ready time, else when placed. */
export function orderWhen(
  order: Pick<Order, 'scheduledFor' | 'readyBy' | 'createdAt'>,
): Date {
  return new Date(order.scheduledFor ?? order.readyBy ?? order.createdAt)
}

export function itemCount(order: Pick<Order, 'items'>): number {
  return order.items.reduce((sum, i) => sum + i.quantity, 0)
}
