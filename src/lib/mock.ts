/**
 * UI-first placeholder data. Shapes loosely mirror the Supabase tables in
 * HomeCookVenture/supabase/migrations so screens can be wired to real queries later.
 * Money is integer CAD cents, like the backend.
 */

export type OrderStatus =
  | 'requested'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'declined'
  | 'cancelled'

export type Fulfilment = 'delivery' | 'pickup'
export type PaymentMethod = 'cash' | 'etransfer'

export interface Kitchen {
  id: string
  name: string
  chef: string
  area: string
  tagline: string
  rating: number
  ratingCount: number
  deliveryFee: number
  deliveryFeeMax?: number
  offersDelivery: boolean
  offersPickup: boolean
  acceptsPreorder: boolean
  acceptsEtransfer: boolean
  isOpen: boolean
  hours: string
  tone: 'brand' | 'accent' | 'promo'
}

export interface Dish {
  id: string
  kitchenId: string
  name: string
  description: string
  category: string
  /** Regular price in cents. */
  price: number
  available: boolean
  portion: string
  /** Percent off `price` (5–90) while on sale. */
  discountPercent?: number | null
  /** ISO time the sale ends; null or missing = no end. */
  discountEndsAt?: string | null
}

export interface OrderItem {
  dishId: string
  name: string
  quantity: number
  unitPrice: number
}

export interface Order {
  id: string
  code: string
  kitchenId: string
  customer: string
  phone: string
  status: OrderStatus
  fulfilment: Fulfilment
  payment: PaymentMethod
  paid: boolean
  items: OrderItem[]
  deliveryFee: number
  deliveryFeeMax?: number
  placedAt: string
  scheduledFor?: string
  readyBy?: string
  address?: string
  note?: string
}

export interface Review {
  id: string
  kitchenId: string
  rating: number
  body: string
  createdAt: string
  isMine: boolean
  reply?: string
}

export const kitchens: Kitchen[] = [
  {
    id: 'mama-adaeze',
    name: "Mama Adaeze's Kitchen",
    chef: 'Adaeze Okonkwo',
    area: 'Toronto, ON',
    tagline: 'Igbo home cooking, slow-simmered soups and fresh swallow.',
    rating: 4.8,
    ratingCount: 126,
    deliveryFee: 500,
    deliveryFeeMax: 900,
    offersDelivery: true,
    offersPickup: true,
    acceptsPreorder: true,
    acceptsEtransfer: true,
    isOpen: true,
    hours: 'Tue to Sun, 11:00 to 20:00',
    tone: 'brand',
  },
  {
    id: 'lagos-pot',
    name: 'Lagos Pot',
    chef: 'Tunde Bakare',
    area: 'Brampton, ON',
    tagline: 'Party jollof, peppered asun and Saturday suya.',
    rating: 4.6,
    ratingCount: 88,
    deliveryFee: 700,
    offersDelivery: true,
    offersPickup: false,
    acceptsPreorder: true,
    acceptsEtransfer: true,
    isOpen: true,
    hours: 'Wed to Sun, 12:00 to 21:00',
    tone: 'accent',
  },
  {
    id: 'calabar-table',
    name: 'Calabar Table',
    chef: 'Ekaete Bassey',
    area: 'Mississauga, ON',
    tagline: 'Afang, edikang ikong and other Efik classics.',
    rating: 4.9,
    ratingCount: 54,
    deliveryFee: 0,
    offersDelivery: true,
    offersPickup: true,
    acceptsPreorder: false,
    acceptsEtransfer: false,
    isOpen: false,
    hours: 'Fri to Sun, 13:00 to 19:00',
    tone: 'promo',
  },
  {
    id: 'iya-bisi',
    name: 'Iya Bisi Bukka',
    chef: 'Bisola Adeyemi',
    area: 'Ottawa, ON',
    tagline: 'Amala, ewedu and gbegiri the way Ibadan does it.',
    rating: 4.7,
    ratingCount: 71,
    deliveryFee: 600,
    deliveryFeeMax: 1100,
    offersDelivery: true,
    offersPickup: true,
    acceptsPreorder: true,
    acceptsEtransfer: true,
    isOpen: true,
    hours: 'Mon to Sat, 10:00 to 19:00',
    tone: 'accent',
  },
  {
    id: 'accra-corner',
    name: 'Accra Corner',
    chef: 'Kwame Mensah',
    area: 'Calgary, AB',
    tagline: 'Waakye, kelewele and light soup from Ghana.',
    rating: 4.5,
    ratingCount: 39,
    deliveryFee: 800,
    offersDelivery: true,
    offersPickup: true,
    acceptsPreorder: false,
    acceptsEtransfer: true,
    isOpen: true,
    hours: 'Thu to Sun, 12:00 to 20:00',
    tone: 'brand',
  },
  {
    id: 'ofada-house',
    name: 'Ofada House',
    chef: 'Folake Ogunleye',
    area: 'Edmonton, AB',
    tagline: 'Ofada rice with ayamase, wrapped in leaves.',
    rating: 4.4,
    ratingCount: 22,
    deliveryFee: 650,
    offersDelivery: false,
    offersPickup: true,
    acceptsPreorder: true,
    acceptsEtransfer: false,
    isOpen: true,
    hours: 'Sat and Sun, 11:00 to 18:00',
    tone: 'promo',
  },
]

export const dishes: Dish[] = [
  {
    id: 'd1',
    kitchenId: 'mama-adaeze',
    name: 'Egusi soup with assorted meat',
    description:
      'Ground melon seed soup with spinach, beef, shaki and stockfish.',
    category: 'soups-stews',
    price: 2450,
    available: true,
    portion: '1 litre',
  },
  {
    id: 'd2',
    kitchenId: 'mama-adaeze',
    name: 'Pounded yam',
    description: 'Smooth, stretchy and made fresh for every order.',
    category: 'swallow',
    price: 800,
    available: true,
    portion: '2 wraps',
  },
  {
    id: 'd3',
    kitchenId: 'mama-adaeze',
    name: 'Ofe onugbu',
    description: 'Bitter leaf soup thickened with cocoyam.',
    category: 'soups-stews',
    price: 2600,
    available: false,
    portion: '1 litre',
  },
  {
    id: 'd4',
    kitchenId: 'mama-adaeze',
    name: 'Puff-puff',
    description: 'Golden, lightly sweet dough balls.',
    category: 'snacks',
    price: 650,
    available: true,
    portion: '12 pieces',
  },
  {
    id: 'd5',
    kitchenId: 'mama-adaeze',
    name: 'Zobo',
    description: 'Hibiscus drink with ginger, pineapple and clove.',
    category: 'drinks',
    price: 500,
    available: true,
    portion: '1 litre',
  },
  {
    id: 'd6',
    kitchenId: 'lagos-pot',
    name: 'Party jollof rice',
    description: 'Smoky bottom-pot jollof with fried plantain.',
    category: 'rice-grains',
    price: 1850,
    available: true,
    portion: '2 servings',
  },
  {
    id: 'd7',
    kitchenId: 'lagos-pot',
    name: 'Peppered asun',
    description: 'Grilled goat tossed in scotch bonnet and onions.',
    category: 'grills-suya',
    price: 2200,
    available: true,
    portion: '500 g',
  },
  {
    id: 'd8',
    kitchenId: 'lagos-pot',
    name: 'Beef suya',
    description: 'Thin-sliced beef with yaji spice, onions and tomato.',
    category: 'grills-suya',
    price: 1600,
    available: true,
    portion: '6 sticks',
  },
  {
    id: 'd9',
    kitchenId: 'lagos-pot',
    name: 'Moi moi',
    description: 'Steamed bean pudding with egg and fish.',
    category: 'snacks',
    price: 450,
    available: true,
    portion: '1 wrap',
  },
  {
    id: 'd10',
    kitchenId: 'calabar-table',
    name: 'Afang soup',
    description: 'Afang and waterleaf with periwinkle and dried fish.',
    category: 'soups-stews',
    price: 2900,
    available: true,
    portion: '1 litre',
  },
  {
    id: 'd11',
    kitchenId: 'calabar-table',
    name: 'Garri (eba)',
    description: 'Yellow garri, made to order.',
    category: 'swallow',
    price: 600,
    available: true,
    portion: '2 wraps',
  },
  {
    id: 'd12',
    kitchenId: 'iya-bisi',
    name: 'Amala with ewedu and gbegiri',
    description: 'The full abula, with beef stew.',
    category: 'swallow',
    price: 2100,
    available: true,
    portion: '1 plate',
  },
  {
    id: 'd13',
    kitchenId: 'iya-bisi',
    name: 'Efo riro',
    description: 'Spinach stew with locust beans and assorted meat.',
    category: 'soups-stews',
    price: 2300,
    available: true,
    portion: '1 litre',
  },
  {
    id: 'd14',
    kitchenId: 'accra-corner',
    name: 'Waakye',
    description: 'Rice and beans with shito, gari and boiled egg.',
    category: 'rice-grains',
    price: 1750,
    available: true,
    portion: '1 plate',
  },
  {
    id: 'd15',
    kitchenId: 'accra-corner',
    name: 'Kelewele',
    description: 'Spiced fried ripe plantain.',
    category: 'snacks',
    price: 700,
    available: true,
    portion: '1 tray',
  },
  {
    id: 'd16',
    kitchenId: 'ofada-house',
    name: 'Ofada rice and ayamase',
    description: 'Local rice with green pepper stew.',
    category: 'rice-grains',
    price: 1950,
    available: true,
    portion: '1 plate',
  },
]

/** Orders for the signed-in chef's kitchen (Mama Adaeze's Kitchen). */
export const kitchenOrders: Order[] = [
  {
    id: 'o1',
    code: 'PT-4821',
    kitchenId: 'mama-adaeze',
    customer: 'Chiamaka Eze',
    phone: '(647) 318-2290',
    status: 'requested',
    fulfilment: 'delivery',
    payment: 'etransfer',
    paid: false,
    items: [
      {
        dishId: 'd1',
        name: 'Egusi soup with assorted meat',
        quantity: 2,
        unitPrice: 2450,
      },
      { dishId: 'd2', name: 'Pounded yam', quantity: 2, unitPrice: 800 },
    ],
    deliveryFee: 500,
    deliveryFeeMax: 900,
    placedAt: '2026-11-06T16:42:00',
    address: '88 Dundas St W, Unit 1204, Toronto',
    note: 'Please call when downstairs.',
  },
  {
    id: 'o2',
    code: 'PT-4822',
    kitchenId: 'mama-adaeze',
    customer: 'Segun Afolabi',
    phone: '(416) 902-7713',
    status: 'requested',
    fulfilment: 'pickup',
    payment: 'cash',
    paid: false,
    items: [{ dishId: 'd4', name: 'Puff-puff', quantity: 3, unitPrice: 650 }],
    deliveryFee: 0,
    placedAt: '2026-11-06T16:55:00',
    scheduledFor: '2026-11-07T13:00:00',
  },
  {
    id: 'o3',
    code: 'PT-4815',
    kitchenId: 'mama-adaeze',
    customer: 'Nneka Obi',
    phone: '(437) 551-0368',
    status: 'accepted',
    fulfilment: 'delivery',
    payment: 'etransfer',
    paid: true,
    items: [
      {
        dishId: 'd1',
        name: 'Egusi soup with assorted meat',
        quantity: 1,
        unitPrice: 2450,
      },
      { dishId: 'd5', name: 'Zobo', quantity: 2, unitPrice: 500 },
    ],
    deliveryFee: 700,
    placedAt: '2026-11-06T15:10:00',
    readyBy: '2026-11-06T18:00:00',
    address: '12 Wellesley St E, Toronto',
  },
  {
    id: 'o4',
    code: 'PT-4811',
    kitchenId: 'mama-adaeze',
    customer: 'Kelechi Nwosu',
    phone: '(647) 220-4417',
    status: 'preparing',
    fulfilment: 'pickup',
    payment: 'cash',
    paid: false,
    items: [
      { dishId: 'd2', name: 'Pounded yam', quantity: 4, unitPrice: 800 },
      {
        dishId: 'd1',
        name: 'Egusi soup with assorted meat',
        quantity: 2,
        unitPrice: 2450,
      },
    ],
    deliveryFee: 0,
    placedAt: '2026-11-06T14:20:00',
    readyBy: '2026-11-06T17:30:00',
  },
  {
    id: 'o5',
    code: 'PT-4808',
    kitchenId: 'mama-adaeze',
    customer: 'Amara Uche',
    phone: '(416) 774-9031',
    status: 'preparing',
    fulfilment: 'delivery',
    payment: 'etransfer',
    paid: true,
    items: [
      { dishId: 'd4', name: 'Puff-puff', quantity: 2, unitPrice: 650 },
      { dishId: 'd5', name: 'Zobo', quantity: 1, unitPrice: 500 },
    ],
    deliveryFee: 500,
    placedAt: '2026-11-06T13:48:00',
    readyBy: '2026-11-06T17:15:00',
    address: '301 Front St W, Toronto',
  },
  {
    id: 'o6',
    code: 'PT-4804',
    kitchenId: 'mama-adaeze',
    customer: 'Ifeoma Chukwu',
    phone: '(905) 318-6672',
    status: 'ready',
    fulfilment: 'pickup',
    payment: 'cash',
    paid: false,
    items: [
      {
        dishId: 'd1',
        name: 'Egusi soup with assorted meat',
        quantity: 1,
        unitPrice: 2450,
      },
    ],
    deliveryFee: 0,
    placedAt: '2026-11-06T12:05:00',
    readyBy: '2026-11-06T16:30:00',
  },
  {
    id: 'o7',
    code: 'PT-4799',
    kitchenId: 'mama-adaeze',
    customer: 'Obinna Ibe',
    phone: '(647) 883-1205',
    status: 'completed',
    fulfilment: 'delivery',
    payment: 'etransfer',
    paid: true,
    items: [
      { dishId: 'd2', name: 'Pounded yam', quantity: 2, unitPrice: 800 },
      {
        dishId: 'd1',
        name: 'Egusi soup with assorted meat',
        quantity: 1,
        unitPrice: 2450,
      },
    ],
    deliveryFee: 600,
    placedAt: '2026-11-06T10:30:00',
    address: '45 Bay St, Toronto',
  },
  {
    id: 'o8',
    code: 'PT-4796',
    kitchenId: 'mama-adaeze',
    customer: 'Funmi Lawal',
    phone: '(416) 410-5528',
    status: 'completed',
    fulfilment: 'pickup',
    payment: 'cash',
    paid: true,
    items: [{ dishId: 'd4', name: 'Puff-puff', quantity: 1, unitPrice: 650 }],
    deliveryFee: 0,
    placedAt: '2026-11-06T09:55:00',
  },
  {
    id: 'o9',
    code: 'PT-4790',
    kitchenId: 'mama-adaeze',
    customer: 'Emeka Okafor',
    phone: '(437) 209-8814',
    status: 'declined',
    fulfilment: 'delivery',
    payment: 'cash',
    paid: false,
    items: [{ dishId: 'd3', name: 'Ofe onugbu', quantity: 1, unitPrice: 2600 }],
    deliveryFee: 500,
    placedAt: '2026-11-05T19:12:00',
  },
]

/** Orders placed by the signed-in customer. */
export const myOrders: Order[] = [
  { ...kitchenOrders[2], id: 'm1', customer: 'You' },
  {
    id: 'm2',
    code: 'PT-4819',
    kitchenId: 'lagos-pot',
    customer: 'You',
    phone: '(647) 555-0142',
    status: 'requested',
    fulfilment: 'delivery',
    payment: 'cash',
    paid: false,
    items: [
      { dishId: 'd6', name: 'Party jollof rice', quantity: 1, unitPrice: 1850 },
      { dishId: 'd8', name: 'Beef suya', quantity: 1, unitPrice: 1600 },
    ],
    deliveryFee: 700,
    placedAt: '2026-11-06T16:20:00',
    address: '12 Wellesley St E, Toronto',
  },
  {
    id: 'm3',
    code: 'PT-4612',
    kitchenId: 'iya-bisi',
    customer: 'You',
    phone: '(647) 555-0142',
    status: 'completed',
    fulfilment: 'pickup',
    payment: 'etransfer',
    paid: true,
    items: [
      {
        dishId: 'd12',
        name: 'Amala with ewedu and gbegiri',
        quantity: 2,
        unitPrice: 2100,
      },
    ],
    deliveryFee: 0,
    placedAt: '2026-10-28T12:40:00',
  },
  {
    id: 'm4',
    code: 'PT-4533',
    kitchenId: 'calabar-table',
    customer: 'You',
    phone: '(647) 555-0142',
    status: 'cancelled',
    fulfilment: 'delivery',
    payment: 'cash',
    paid: false,
    items: [
      { dishId: 'd10', name: 'Afang soup', quantity: 1, unitPrice: 2900 },
    ],
    deliveryFee: 0,
    placedAt: '2026-10-19T18:02:00',
  },
]

export const reviews: Review[] = [
  {
    id: 'r1',
    kitchenId: 'mama-adaeze',
    rating: 5,
    body: 'The egusi tasted like my mum made it. Pounded yam was still warm when it arrived.',
    createdAt: '2026-11-02',
    isMine: false,
    reply: 'Thank you! Tell your mum we said hello.',
  },
  {
    id: 'r2',
    kitchenId: 'mama-adaeze',
    rating: 4,
    body: 'Generous portions. Delivery took a bit longer than quoted but worth the wait.',
    createdAt: '2026-10-29',
    isMine: true,
  },
  {
    id: 'r3',
    kitchenId: 'mama-adaeze',
    rating: 5,
    body: 'Best puff-puff in Toronto, no contest.',
    createdAt: '2026-10-21',
    isMine: false,
  },
  {
    id: 'r4',
    kitchenId: 'mama-adaeze',
    rating: 2,
    body: 'Soup was too salty for me this time.',
    createdAt: '2026-10-14',
    isMine: false,
  },
]

export function kitchenById(id: string): Kitchen | undefined {
  return kitchens.find((k) => k.id === id)
}

export function dishesFor(kitchenId: string): Dish[] {
  return dishes.filter((d) => d.kitchenId === kitchenId)
}

export function orderSubtotal(order: Pick<Order, 'items'>): number {
  return order.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0)
}

export function orderTotal(
  order: Pick<Order, 'items' | 'deliveryFee'>,
): number {
  return orderSubtotal(order) + order.deliveryFee
}

/** The chef console's "signed-in" kitchen. */
export const myKitchen = kitchens[0]

export const pointsSummary = {
  total: 1840,
  month: 420,
  rank: 7,
  referralCode: 'POT-7K2Q',
  referrals: { invited: 6, active: 3 },
  tiers: [
    {
      name: 'Bronze',
      points: 500,
      gate: '10 counted orders',
      reward: '$25 Uber voucher',
      reached: true,
    },
    {
      name: 'Silver',
      points: 1500,
      gate: '30 counted orders',
      reward: '$50 Uber voucher',
      reached: true,
    },
    {
      name: 'Gold',
      points: 3000,
      gate: '60 counted orders, 4.5 rating',
      reward: '$100 Uber voucher',
      reached: false,
    },
  ],
  events: [
    { label: 'Order PT-4799 completed', points: 20, at: '2026-11-06T11:40:00' },
    { label: 'Fast accept on PT-4815', points: 10, at: '2026-11-06T15:12:00' },
    { label: 'New 5-star review', points: 15, at: '2026-11-02T09:00:00' },
    {
      label: 'Referral: Ofada House published',
      points: 30,
      at: '2026-10-30T14:00:00',
    },
    {
      label: 'Kitchen cancelled PT-4701',
      points: -30,
      at: '2026-10-27T18:10:00',
    },
  ],
}

export const leaderboard = [
  { rank: 1, kitchen: 'Calabar Table', area: 'Mississauga, ON', points: 3120 },
  { rank: 2, kitchen: 'Lagos Pot', area: 'Brampton, ON', points: 2890 },
  { rank: 3, kitchen: 'Iya Bisi Bukka', area: 'Ottawa, ON', points: 2410 },
  { rank: 4, kitchen: 'Accra Corner', area: 'Calgary, AB', points: 2205 },
  { rank: 5, kitchen: 'Suya Spot YEG', area: 'Edmonton, AB', points: 2040 },
  { rank: 6, kitchen: 'Naija Bowl', area: 'Winnipeg, MB', points: 1915 },
  {
    rank: 7,
    kitchen: "Mama Adaeze's Kitchen",
    area: 'Toronto, ON',
    points: 1840,
    isMe: true,
  },
  { rank: 8, kitchen: 'Ofada House', area: 'Edmonton, AB', points: 1622 },
]
