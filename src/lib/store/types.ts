// The shape of everything the store works with: orders, payments, stock, coupons and requests.
// The customer, staff and admin screens all use these, in demo mode and live.

import type { Product } from '@/data/mock';

export type { Product };

// ---------------------------------------------------------------- products

// A photo just taken or chosen on this phone.
export type PickedPhoto = { uri: string; type: string };

// What an admin fills in for a product.
export type ProductDetails = {
  name: string;
  unit: string;
  category: string;
  description: string;
  price: number;
  expiry: string; // YYYY-MM-DD, or empty
  photo?: PickedPhoto;
};

// ---------------------------------------------------------------- orders

export type OrderStatus = 'New' | 'Packed' | 'Out for delivery' | 'Delivered' | 'Failed' | 'Cancelled';
export type ProofKind = 'Photo' | 'Handed over'; // a photo at the door, or given by hand without one
export type Substitute = 'replace' | 'call'; // what to do when an item is out of stock

export type OrderItem = {
  id: string;
  productId: string;
  name: string;
  qty: number;
  unit: string;
  price: number; // price on the day of the order
  packed: boolean;
  missing: boolean; // not found while packing, so not charged
};

export type Order = {
  no: string; // KM-500001
  channel: 'app' | 'counter'; // ordered in the app, or sold at the counter
  status: OrderStatus;
  at: string; // ISO time, used for sorting and reports
  placedAt: string; // the same time, written for people
  customer: string;
  phone: string;
  address: string;
  note: string;
  method: PaymentMethod; // how the customer chose to pay
  items: OrderItem[];
  payments: Transaction[]; // newest first
  discountPercent: number;
  deliveryCharge: number; // as it was on the day of the order
  couponCode?: string;
  substitute: Substitute;
  billNo?: number; // given when the order is packed
  billedAt?: string; // ISO time
  rider?: string;
  proof?: ProofKind;
  proofPhoto?: string; // where the delivery photo is stored. Open it with deliveryPhoto()
  failReason?: string;
  cancelReason?: string;
  restocked?: boolean; // the items came back into stock with a full refund
};

// ---------------------------------------------------------------- payments

export type PaymentMethod = 'cash' | 'esewa' | 'khalti' | 'banking';

// One movement of money. An order can have several, for example a payment and later a refund.
export type Transaction = {
  id: string;
  orderNo: string;
  kind: 'payment' | 'refund';
  method: PaymentMethod;
  amount: number; // always positive; `kind` says which way the money went
  status: 'pending' | 'paid' | 'failed'; // pending: an admin still has to check that the money arrived
  reference: string; // transaction code from the wallet or bank
  at: string; // ISO time
};

// ---------------------------------------------------------------- the store's own rules

export type StoreRules = {
  deliveryCharge: number; // whole rupees, 0 for none
  freeDeliveryFrom: number; // 0: never free
  minimumOrder: number; // 0: no minimum
  opensAt: string; // "07:00" in Nepal time, or empty when the store is always open
  closesAt: string;
  ordersWhenClosed: boolean; // take orders outside these hours and deliver them later
  autoEsewa: boolean; // the wallet confirms payments itself (needs a merchant account)
  autoKhalti: boolean;
};

// ---------------------------------------------------------------- employees and notifications

export type Employee = { id: string; name: string; email: string; role: 'staff' | 'admin' };

// The words for each kind are in supabase/functions/_shared/notice-text.ts.
export type Notice = {
  id: string;
  kind: string;
  vars: Record<string, string | number | null>;
  orderNo?: string;
  at: string; // ISO time
  seen: boolean;
};

// What this person wants to hear about. Customers use only `orders`.
export type NoticeChoice = { orders: boolean; stock: boolean; deliveries: boolean };

// ---------------------------------------------------------------- store work

export type Coupon = { code: string; percent: number; active: boolean };

export type Purchase = {
  id: string;
  supplier: string;
  productId: string;
  qty: number;
  status: 'Ordered' | 'Received';
  date: string;
};

export type BulkRequest = { id: string; date: string; name: string; phone: string; detail: string; neededBy: string };

export type StockEntry = {
  id: string;
  at: string;
  productName: string;
  before: number;
  after: number;
  reason: string;
  note: string;
};

// ---------------------------------------------------------------- what the screens send

export type Line = { productId: string; qty: number };

export type NewOrder = {
  // In live mode the server takes the name, phone and address from the customer's account instead.
  customer: string;
  phone: string;
  address: string;
  note: string;
  method: PaymentMethod;
  reference?: string; // needed when paying online
  couponCode?: string;
  substitute: Substitute;
  lines: Line[];
};

export type CounterSale = {
  customer: string;
  phone: string;
  method: PaymentMethod;
  reference: string;
  lines: Line[];
};

// ---------------------------------------------------------------- everything useOperations() gives a screen

export type OperationsValue = {
  // Shop
  products: Product[];
  findProduct: (productId: string) => Product | undefined;
  stock: Record<string, number>;
  prices: Record<string, number>;
  available: Record<string, boolean>;
  expiry: Record<string, string>;
  coupons: Coupon[];
  festival: boolean;
  priceOf: (productId: string) => number;
  isOnSale: (productId: string) => boolean;

  // Orders. A customer gets only their own; staff and admin get all of them.
  orders: Order[];
  findOrder: (no: string) => Order | undefined;
  // These two give back the order number. They throw a StoreError when the order is refused.
  placeOrder: (input: NewOrder) => Promise<string>;
  counterSale: (input: CounterSale) => Promise<string>;

  // Packing and delivery
  setItemPacked: (no: string, itemId: string, packed: boolean) => void;
  reportMissing: (no: string, itemId: string) => void;
  markPacked: (no: string) => void;
  riders: string[]; // names of the staff accounts
  assignRider: (no: string, rider: string) => void;
  startDelivery: (no: string) => void;
  // Throws a StoreError when the photo could not be saved, so the rider can try again.
  markDelivered: (no: string, proof: ProofKind, photo?: PickedPhoto) => Promise<void>;
  deliveryPhoto: (order: Order) => Promise<string | null>; // an address that opens the photo for a short time
  markFailed: (no: string, reason: string) => void;
  reschedule: (no: string) => void;

  // Admin: orders and payments
  // These wait for the server and throw a StoreError when the change is refused, so the screen can say why.
  setItemQty: (no: string, itemId: string, qty: number) => void;
  cancelOrder: (no: string, reason: string) => Promise<void>;
  settlePayment: (id: string, received: boolean) => Promise<void>;
  recordPayment: (no: string, method: PaymentMethod, reference: string) => Promise<void>;
  // restock: the customer brought everything back, so the items go back into stock. Only with a full refund.
  recordRefund: (no: string, amount: number, method: PaymentMethod, reference: string, restock: boolean) => Promise<void>;

  // Stock and products
  log: StockEntry[];
  adjustStock: (productId: string, count: number, reason: string, note: string) => void;
  // These two throw a StoreError when the details are refused.
  addProduct: (details: ProductDetails, stock: number) => Promise<void>;
  saveProduct: (productId: string, details: ProductDetails) => Promise<void>;
  setAvailable: (productId: string, on: boolean) => void;
  purchases: Purchase[];
  addPurchase: (supplier: string, productId: string, qty: number) => Promise<void>; // throws a StoreError
  receivePurchase: (id: string) => void;

  // Customers and offers
  blocked: Record<string, boolean>; // by phone number
  setBlocked: (phone: string, on: boolean) => Promise<void>; // throws a StoreError
  addCoupon: (code: string, percent: number) => Promise<void>; // throws a StoreError, also for a code that exists
  toggleCoupon: (code: string) => void;
  setFestival: (on: boolean) => void;
  bulkRequests: BulkRequest[];
  addBulkRequest: (input: Omit<BulkRequest, 'id' | 'date'>) => void;

  // The store's rules. saveRules throws a StoreError when they are refused.
  rules: StoreRules;
  rulesLoaded: boolean; // false until the real rules have come from the server: never save a form made before that
  saveRules: (rules: StoreRules) => Promise<void>;

  // Employees, for admins
  employees: Employee[];
  addEmployee: (email: string, name: string, role: Employee['role']) => Promise<void>; // throws a StoreError
  setEmployeeRole: (id: string, role: Employee['role'] | 'customer') => Promise<void>; // 'customer' takes the access away; throws a StoreError

  // Notifications, newest first
  notices: Notice[];
  markNoticesSeen: () => void;
  noticeChoice: NoticeChoice;
  setNoticeChoice: (choice: NoticeChoice) => void;

  // Payments that eSewa or Khalti confirm by themselves
  startWallet: (no: string, wallet: 'esewa' | 'khalti', returnTo: string) => Promise<string>; // the page to pay on
  checkWallets: () => Promise<void>; // ask the wallets about payments that are still open

  // Data from the server
  loading: boolean;
  refresh: () => Promise<void>;
  problem: string | null; // why the last change did not work, shown by <StoreNotice />
  clearProblem: () => void;
};
