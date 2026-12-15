// The demo store: sample orders and payments kept in memory. Closing the app puts everything back.
// Used until the backend is set up (see docs/BACKEND.md), so every screen can be tried without a server.
//
// The rules here copy the database functions in supabase/migrations, so both behave the same.
import { useMemo, useState, type PropsWithChildren } from 'react';

import { products as shipped, type Product } from '@/data/mock';
import { balanceDue, orderPaid, orderTotal } from '@/lib/billing';
import { when } from '@/lib/format';
import { useProfile } from '@/lib/profile';
import { DEMO_ADMIN, useSession, type Role } from '@/lib/session';
import { OperationsContext } from '@/lib/store/context';
import { toStoreError } from '@/lib/store/errors';
import { deliveryFor, isAutomatic, isOpen, LOW_STOCK, noRules } from '@/lib/store/rules';
import type {
  BulkRequest,
  Coupon,
  Employee,
  Line,
  Notice,
  NoticeChoice,
  OperationsValue,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Purchase,
  StockEntry,
  StoreRules,
  Transaction,
} from '@/lib/store/types';

// ---------------------------------------------------------------- sample orders

const sellable = shipped.filter((p) => !p.licensePending);
const DEMO_PHONE = '+977 98XXXXXXXX';
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();

// Numbers for new records. Each call gives the next one.
let lastTransaction = 1000;
let lastRecord = 100;
const nextTransaction = () => `${++lastTransaction}`;
const nextRecord = () => `${++lastRecord}`;

function transaction(
  orderNo: string,
  kind: Transaction['kind'],
  method: PaymentMethod,
  amount: number,
  status: Transaction['status'],
  reference: string,
  at = new Date().toISOString(),
): Transaction {
  return { id: nextTransaction(), orderNo, kind, method, amount, status, reference, at };
}

function seed(input: {
  no: string;
  status: OrderStatus;
  minutes: number; // how long ago it was placed
  customer: string;
  ward: number;
  note?: string;
  method?: PaymentMethod;
  payment?: Transaction['status']; // leave out for cash that is not collected yet
  bill?: number;
  from: number; // which products: the first one, and how many
  count: number;
}): Order {
  const at = minutesAgo(input.minutes);
  const method = input.method ?? 'cash';
  const items: OrderItem[] = sellable.slice(input.from, input.from + input.count).map((p, i) => ({
    id: `${input.no}-${i}`,
    productId: p.id,
    name: p.name,
    qty: 1 + (i % 2),
    unit: p.unit,
    price: p.price,
    packed: input.status !== 'New',
    missing: false,
  }));
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  return {
    no: input.no,
    channel: 'app',
    status: input.status,
    at,
    placedAt: when(at),
    customer: input.customer,
    phone: DEMO_PHONE,
    address: `Ward ${input.ward}, Kohalpur, Banke`,
    note: input.note ?? '',
    method,
    items,
    payments: input.payment
      ? [transaction(input.no, 'payment', method, total, input.payment, method === 'cash' ? 'Collected on delivery' : 'DEMO-4821', at)]
      : [],
    discountPercent: 0,
    deliveryCharge: 0,
    substitute: 'replace',
    billNo: input.bill,
    billedAt: input.bill ? at : undefined,
  };
}

const gate = 'Gate is blue. Call on arrival.';
// Newest first, as everywhere in the app.
const seedOrders: Order[] = [
  seed({ no: 'KM-482931', status: 'New', minutes: 12, customer: 'Gita Karki', ward: 4, from: 0, count: 4 }),
  seed({ no: 'KM-482926', status: 'New', minutes: 25, customer: 'Hari Chaudhary', ward: 7, method: 'esewa', payment: 'pending', from: 4, count: 5 }),
  seed({ no: 'KM-482924', status: 'Packed', minutes: 48, customer: 'Maya Tharu', ward: 2, bill: 6, from: 9, count: 2 }),
  seed({ no: 'KM-482913', status: 'New', minutes: 55, customer: 'Sita Gurung', ward: 10, note: gate, from: 20, count: 2 }),
  seed({ no: 'KM-482911', status: 'Packed', minutes: 70, customer: 'Bishnu Oli', ward: 2, method: 'khalti', payment: 'paid', bill: 5, from: 18, count: 2 }),
  seed({ no: 'KM-482907', status: 'Packed', minutes: 80, customer: 'Ram Thapa', ward: 7, note: 'Second floor, bell says Thapa.', bill: 4, from: 14, count: 4 }),
  seed({ no: 'KM-482903', status: 'Out for delivery', minutes: 95, customer: 'Sita Gurung', ward: 4, note: gate, bill: 3, from: 11, count: 3 }),
  seed({ no: 'KM-482820', status: 'Delivered', minutes: 1500, customer: 'Maya Tharu', ward: 2, method: 'esewa', payment: 'paid', bill: 2, from: 30, count: 4 }),
  seed({ no: 'KM-482801', status: 'Delivered', minutes: 4400, customer: 'Sita Gurung', ward: 10, payment: 'paid', bill: 1, from: 22, count: 2 }),
];

// Employees in the demo. The last one is whoever is signed in as admin.
const seedEmployees: Employee[] = [
  { id: 'e-1', name: 'Anita (Bike 3)', email: 'anita@example.com', role: 'staff' },
  { id: 'e-2', name: 'Ramesh (Bike 1)', email: 'ramesh@example.com', role: 'staff' },
  { id: 'e-3', name: 'Suman (Bike 2)', email: 'suman@example.com', role: 'staff' },
  { id: 'me', name: 'Store owner', email: DEMO_ADMIN, role: 'admin' },
];

// Live, every person has their own notifications. Here one list is kept, with who each is for.
type DemoNotice = Notice & { to: 'customer' | 'employees' | 'admins'; by: Role; customer?: string };

// ---------------------------------------------------------------- the provider

export function DemoOperationsProvider({ children }: PropsWithChildren) {
  const [orders, setOrders] = useState<Order[]>(seedOrders);
  const [products, setProducts] = useState<Product[]>(shipped);
  const [stock, setStock] = useState<Record<string, number>>(() => Object.fromEntries(shipped.map((p) => [p.id, p.stock])));
  const [log, setLog] = useState<StockEntry[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [available, setAvailable] = useState<Record<string, boolean>>({});
  const [expiry, setExpiry] = useState<Record<string, string>>({});
  const [blocked, setBlocked] = useState<Record<string, boolean>>({});
  const [coupons, setCoupons] = useState<Coupon[]>([
    { code: 'WELCOME10', percent: 10, active: true },
    { code: 'DASHAIN5', percent: 5, active: false },
  ]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [festival, setFestival] = useState(false);
  const [bulkRequests, setBulkRequests] = useState<BulkRequest[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [rules, setRules] = useState<StoreRules>(noRules);
  const [employees, setEmployees] = useState<Employee[]>(seedEmployees);
  const [allNotices, setAllNotices] = useState<DemoNotice[]>([]);
  const [noticeChoice, setNoticeChoice] = useState<NoticeChoice>({ orders: true, stock: true, deliveries: true });
  const { role } = useSession();
  const { profile } = useProfile();

  const value = useMemo<OperationsValue>(() => {
    const now = () => new Date().toISOString();
    const findProduct = (id: string) => products.find((p) => p.id === id);
    const priceOf = (id: string) => prices[id] ?? findProduct(id)?.price ?? 0;
    // On sale means: shown in the shop, licensed, and in stock.
    const isOnSale = (id: string) => {
      const p = findProduct(id);
      return !!p && !p.licensePending && available[id] !== false && (stock[id] ?? 0) > 0;
    };

    // ------------------------------------------------ helpers

    // Changes one order, but only when it is at a step that allows the change.
    const change = (no: string, from: OrderStatus[], next: (o: Order) => Order) =>
      setOrders((current) => current.map((o) => (o.no === no && from.includes(o.status) ? next(o) : o)));

    // Writes a notification, as the database does live.
    const tell = (to: DemoNotice['to'], about: keyof NoticeChoice, kind: string, vars: Notice['vars'], order?: Order) => {
      if (!noticeChoice[about]) return;
      const notice = { id: `N-${nextRecord()}`, kind, vars, orderNo: order?.no, at: now(), seen: false, to, by: role, customer: order?.customer };
      setAllNotices((current) => [notice, ...current].slice(0, 50));
    };
    const isMine = (n: DemoNotice) => {
      if (n.to === 'customer') return role === 'customer' && n.customer === profile.name;
      return n.by !== role && (role === 'admin' || (role === 'staff' && n.to === 'employees'));
    };

    // Moves stock up or down and writes each change in the stock log.
    const moveStock = (moves: { productId: string; by: number }[], reason: string, note: string) => {
      const real = moves.filter((m) => m.by !== 0);
      setStock((current) => {
        const next = { ...current };
        for (const m of real) next[m.productId] = Math.max(0, (next[m.productId] ?? 0) + m.by);
        return next;
      });
      const entries = real.map((m) => {
        const before = stock[m.productId] ?? 0;
        if (before > LOW_STOCK && before + m.by <= LOW_STOCK) {
          tell('employees', 'stock', 'low_stock', { name: findProduct(m.productId)?.name ?? '', count: Math.max(0, before + m.by) });
        }
        return {
          id: `L-${nextRecord()}`,
          at: when(now()),
          productName: findProduct(m.productId)?.name ?? m.productId,
          before,
          after: Math.max(0, before + m.by),
          reason,
          note,
        };
      });
      setLog((current) => [...entries, ...current]);
    };

    const tellCustomer = (no: string, kind: string, more: Notice['vars'] = {}) => {
      const order = orders.find((o) => o.no === no);
      if (order) tell('customer', 'orders', kind, { no, ...more }, order);
    };

    const nextBill = () => Math.max(0, ...orders.map((o) => o.billNo ?? 0)) + 1;
    const fail = (code: string) => setProblem(toStoreError(code).text);
    // For the changes a screen waits for: the screen shows why, as it does live.
    const refuse = (code: string): never => {
      throw toStoreError(code);
    };

    // Checks the lines, takes them off the shelf and turns them into order items.
    const takeLines = (no: string, lines: Line[], reason: string, packed: boolean): OrderItem[] => {
      const wanted = lines.filter((l) => l.qty > 0);
      if (wanted.length === 0) throw toStoreError('empty_order');
      for (const line of wanted) {
        const name = findProduct(line.productId)?.name ?? line.productId;
        if (!isOnSale(line.productId)) throw toStoreError(`not_for_sale:${name}`);
        if (line.qty > (stock[line.productId] ?? 0)) throw toStoreError(`not_enough_stock:${name}`);
      }
      moveStock(wanted.map((l) => ({ productId: l.productId, by: -l.qty })), reason, no);
      return wanted.map((line, i) => ({
        id: `${no}-${i}`,
        productId: line.productId,
        name: findProduct(line.productId)?.name ?? line.productId,
        qty: line.qty,
        unit: findProduct(line.productId)?.unit ?? '',
        price: priceOf(line.productId),
        packed,
        missing: false,
      }));
    };

    const newNo = () => `KM-${Date.now().toString().slice(-6)}`;

    return {
      // ------------------------------------------------ shop
      products,
      findProduct,
      stock,
      prices,
      available,
      expiry,
      coupons,
      festival,
      priceOf,
      isOnSale,

      // ------------------------------------------------ orders
      orders,
      findOrder: (no) => orders.find((o) => o.no === no),

      placeOrder: async (input) => {
        if (blocked[input.phone]) throw toStoreError('blocked');
        if (!rules.ordersWhenClosed && !isOpen(rules)) throw toStoreError('store_closed');
        const reference = (input.reference ?? '').trim();
        if (input.method !== 'cash' && !isAutomatic(rules, input.method) && reference.length < 4) throw toStoreError('reference_needed');
        const itemTotal = input.lines.reduce((sum, l) => sum + priceOf(l.productId) * l.qty, 0);
        if (itemTotal < rules.minimumOrder) throw toStoreError(`below_minimum:${rules.minimumOrder}`);
        const coupon = input.couponCode ? coupons.find((c) => c.code === input.couponCode && c.active) : undefined;
        if (input.couponCode && !coupon) throw toStoreError('bad_coupon');
        const no = newNo();
        const at = now();
        const order: Order = {
          no,
          channel: 'app',
          status: 'New',
          at,
          placedAt: when(at),
          customer: input.customer,
          phone: input.phone,
          address: input.address,
          note: input.note,
          method: input.method,
          items: takeLines(no, input.lines, 'Order placed', false),
          payments: [],
          discountPercent: coupon?.percent ?? 0,
          deliveryCharge: 0,
          couponCode: coupon?.code,
          substitute: input.substitute,
        };
        order.deliveryCharge = deliveryFor(rules, orderTotal(order));
        const total = balanceDue(order);
        tell('employees', 'orders', 'new_order', { no, name: order.customer }, order);
        // A payment with a typed code waits for an admin to check it, exactly as it does live.
        if (input.method !== 'cash' && reference.length >= 4 && total > 0) {
          order.payments = [transaction(no, 'payment', input.method, total, 'pending', reference, at)];
          tell('admins', 'orders', 'payment_to_check', { no, amount: total }, order);
        }
        setOrders((current) => [order, ...current]);
        return no;
      },

      counterSale: async (input) => {
        const no = newNo();
        const at = now();
        const order: Order = {
          no,
          channel: 'counter',
          status: 'Delivered',
          at,
          placedAt: when(at),
          customer: input.customer.trim() || 'Walk-in customer',
          phone: input.phone.trim(),
          address: '',
          note: '',
          method: input.method,
          items: takeLines(no, input.lines, 'Counter sale', true),
          payments: [],
          discountPercent: 0,
          deliveryCharge: 0,
          substitute: 'replace',
          billNo: nextBill(),
          billedAt: at,
        };
        order.payments = [transaction(no, 'payment', input.method, balanceDue(order), 'paid', input.reference.trim(), at)];
        setOrders((current) => [order, ...current]);
        return no;
      },

      // ------------------------------------------------ packing and delivery
      setItemPacked: (no, itemId, packed) =>
        change(no, ['New'], (o) => ({
          ...o,
          items: o.items.map((i) => (i.id === itemId ? { ...i, packed, missing: packed ? false : i.missing } : i)),
        })),
      reportMissing: (no, itemId) =>
        change(no, ['New'], (o) => ({
          ...o,
          items: o.items.map((i) => (i.id === itemId ? { ...i, missing: true, packed: false } : i)),
        })),
      markPacked: (no) => {
        const bill = nextBill();
        change(no, ['New'], (o) => ({ ...o, status: 'Packed', billNo: bill, billedAt: now() }));
        tellCustomer(no, 'order_packed');
      },
      assignRider: (no, rider) => change(no, ['Packed'], (o) => ({ ...o, rider })),
      startDelivery: (no) => {
        change(no, ['Packed'], (o) => ({ ...o, status: 'Out for delivery' }));
        tellCustomer(no, 'order_out');
      },
      markDelivered: async (no, proof, photo) => {
        if (proof === 'Photo' && !photo) throw toStoreError('photo_needed');
        const order = orders.find((o) => o.no === no);
        if (!order) return;
        // The rider collects what is still owed in cash, so that payment is written down here.
        const due = balanceDue(order);
        const waiting = order.payments.some((p) => p.status === 'pending');
        const collected = due > 0 && !waiting ? [transaction(no, 'payment', 'cash', due, 'paid', 'Collected on delivery')] : [];
        change(no, ['Out for delivery'], (o) => ({
          ...o,
          status: 'Delivered',
          proof,
          proofPhoto: photo?.uri,
          payments: [...collected, ...o.payments],
        }));
        tell('employees', 'deliveries', 'delivery_done', { no }, order);
        tellCustomer(no, 'order_delivered');
      },
      deliveryPhoto: async (order) => order.proofPhoto ?? null,
      markFailed: (no, reason) => {
        change(no, ['Out for delivery'], (o) => ({ ...o, status: 'Failed', failReason: reason }));
        tell('employees', 'deliveries', 'delivery_failed', { no, reason }, orders.find((o) => o.no === no));
        tellCustomer(no, 'order_failed');
      },
      reschedule: (no) => change(no, ['Failed'], (o) => ({ ...o, status: 'Packed', failReason: undefined })),

      // ------------------------------------------------ admin: orders and payments
      setItemQty: (no, itemId, qty) => {
        const order = orders.find((o) => o.no === no);
        const item = order?.items.find((i) => i.id === itemId);
        if (!order || !item || order.status !== 'New') return;
        if (qty <= 0 && order.items.length === 1) return fail('last_item');
        if (qty - item.qty > (stock[item.productId] ?? 0)) {
          return setProblem(`Not enough ${item.name} in stock.`);
        }
        moveStock([{ productId: item.productId, by: item.qty - Math.max(0, qty) }], 'Order changed', no);
        change(no, ['New'], (o) => ({
          ...o,
          items: o.items.map((i) => (i.id === itemId ? { ...i, qty } : i)).filter((i) => i.qty > 0),
        }));
      },
      cancelOrder: async (no, reason) => {
        const steps: OrderStatus[] = ['New', 'Packed', 'Failed'];
        const order = orders.find((o) => o.no === no);
        if (!order) return refuse('order_not_found');
        if (!steps.includes(order.status)) return refuse(`wrong_step:${order.status}`);
        // Everything that was found goes back on the shelf.
        moveStock(order.items.filter((i) => !i.missing).map((i) => ({ productId: i.productId, by: i.qty })), 'Order cancelled', no);
        change(no, steps, (o) => ({ ...o, status: 'Cancelled', cancelReason: reason }));
        tellCustomer(no, 'order_cancelled');
      },
      settlePayment: async (id, received) => {
        const payment = orders.flatMap((o) => o.payments).find((p) => p.id === id);
        if (payment?.status !== 'pending') return refuse('already_settled');
        tellCustomer(payment.orderNo, received ? 'payment_received' : 'payment_not_found', { amount: payment.amount });
        setOrders((current) =>
          current.map((o) => ({
            ...o,
            payments: o.payments.map((p) =>
              p.id === id && p.status === 'pending' ? { ...p, status: received ? 'paid' : 'failed', at: now() } : p,
            ),
          })),
        );
      },
      recordPayment: async (no, method, reference) => {
        const order = orders.find((o) => o.no === no);
        if (!order) return refuse('order_not_found');
        if (order.payments.some((p) => p.status === 'pending')) return refuse('payment_pending');
        const due = balanceDue(order);
        if (due <= 0) return refuse('nothing_due');
        const paid = transaction(no, 'payment', method, due, 'paid', reference.trim());
        setOrders((current) => current.map((o) => (o.no === no ? { ...o, payments: [paid, ...o.payments] } : o)));
      },
      recordRefund: async (no, amount, method, reference, restock) => {
        const order = orders.find((o) => o.no === no);
        if (!order) return refuse('order_not_found');
        if (amount <= 0 || amount > orderPaid(order)) return refuse('bad_refund');
        if (restock && (order.status !== 'Delivered' || order.restocked || amount !== orderPaid(order))) return refuse('bad_return');
        if (restock) {
          const back = order.items.filter((i) => !i.missing).map((i) => ({ productId: i.productId, by: i.qty }));
          moveStock(back, 'Returned by customer', no);
        }
        const back = transaction(no, 'refund', method, amount, 'paid', reference.trim());
        setOrders((current) =>
          current.map((o) => (o.no === no ? { ...o, restocked: o.restocked || restock, payments: [back, ...o.payments] } : o)),
        );
      },

      // ------------------------------------------------ stock and products
      log,
      adjustStock: (id, count, reason, note) =>
        moveStock([{ productId: id, by: Math.max(0, count) - (stock[id] ?? 0) }], reason, note),
      addProduct: async ({ photo, expiry: date, ...details }, count) => {
        const same = (p: Product) =>
          p.name.toLowerCase() === details.name.toLowerCase() && p.unit.toLowerCase() === details.unit.toLowerCase();
        if (products.some(same)) throw toStoreError(`product_exists:${details.name}`);
        const id = `p-new-${nextRecord()}`;
        setProducts((current) => [...current, { ...details, id, stock: count, image: photo && { uri: photo.uri } }]);
        setStock((current) => ({ ...current, [id]: count }));
        setExpiry((current) => ({ ...current, [id]: date }));
        const entry = { id: `L-${nextRecord()}`, at: when(now()), productName: details.name, before: 0, after: count, reason: 'New product', note: '' };
        if (count > 0) setLog((current) => [entry, ...current]);
      },
      saveProduct: async (id, { photo, expiry: date, ...details }) => {
        setProducts((current) =>
          current.map((p) => (p.id === id ? { ...p, ...details, image: photo ? { uri: photo.uri } : p.image } : p)),
        );
        setPrices((current) => ({ ...current, [id]: details.price }));
        setExpiry((current) => ({ ...current, [id]: date }));
      },
      setAvailable: (id, on) => setAvailable((current) => ({ ...current, [id]: on })),
      purchases,
      addPurchase: async (supplier, productId, qty) => {
        if (!findProduct(productId) || !Number.isInteger(qty) || qty < 1 || qty > 100000) return refuse('bad_purchase');
        const order: Purchase = { id: `PO-${nextRecord()}`, supplier, productId, qty, status: 'Ordered', date: when(now()) };
        setPurchases((current) => [order, ...current]);
      },
      receivePurchase: (id) => {
        const order = purchases.find((p) => p.id === id);
        if (!order || order.status === 'Received') return;
        setPurchases((current) => current.map((p) => (p.id === id ? { ...p, status: 'Received' } : p)));
        moveStock([{ productId: order.productId, by: order.qty }], 'Received new stock', id);
      },

      // ------------------------------------------------ customers and offers
      blocked,
      riders: employees.filter((e) => e.role === 'staff').map((e) => e.name),
      setBlocked: async (phone, on) => setBlocked((current) => ({ ...current, [phone]: on })),
      addCoupon: async (code, percent) => {
        const upper = code.trim().toUpperCase();
        if (coupons.some((c) => c.code === upper)) return refuse('coupon_exists');
        setCoupons((current) => [{ code: upper, percent, active: true }, ...current]);
      },
      toggleCoupon: (code) =>
        setCoupons((current) => current.map((c) => (c.code === code ? { ...c, active: !c.active } : c))),
      setFestival,
      bulkRequests,
      addBulkRequest: (input) => {
        const request = { ...input, id: `BR-${nextRecord()}`, date: when(now()) };
        setBulkRequests((current) => [request, ...current]);
      },

      // ------------------------------------------------ rules, employees and notifications
      rules,
      rulesLoaded: true,
      saveRules: async (next) => setRules(next),
      employees,
      addEmployee: async (email, name, newRole) => {
        const same = employees.find((e) => e.email === email.toLowerCase());
        if (same?.id === 'me') throw toStoreError('not_yourself');
        // Someone already on the team keeps their role: "Change access" changes it.
        if (same) throw toStoreError(`already_employee:${same.email}`);
        const person: Employee = { id: `e-${nextRecord()}`, name, email: email.toLowerCase(), role: newRole };
        setEmployees((current) => [...current, person]);
      },
      setEmployeeRole: async (id, next) => {
        if (id === 'me') return refuse('not_yourself');
        setEmployees((current) => current.flatMap((e) => (e.id !== id ? [e] : next === 'customer' ? [] : [{ ...e, role: next }])));
      },
      notices: allNotices.filter(isMine),
      markNoticesSeen: () => setAllNotices((current) => current.map((n) => (isMine(n) ? { ...n, seen: true } : n))),
      noticeChoice,
      setNoticeChoice,

      // ------------------------------------------------ wallets: the demo opens no wallet, the money is simply there
      startWallet: async (no, wallet) => {
        const paid = transaction(no, 'payment', wallet, 0, 'paid', 'DEMO-WALLET');
        // The order may have been placed a moment ago, so what is owed is read from the newest list.
        setOrders((current) =>
          current.map((o) => (o.no === no && balanceDue(o) > 0 ? { ...o, payments: [{ ...paid, amount: balanceDue(o) }, ...o.payments] } : o)),
        );
        return '';
      },
      checkWallets: async () => {},

      // ------------------------------------------------ nothing to load in the demo
      loading: false,
      refresh: async () => {},
      problem,
      clearProblem: () => setProblem(null),
    };
  }, [
    products, orders, stock, log, prices, available, expiry, blocked, coupons, purchases, festival, bulkRequests, problem,
    rules, employees, allNotices, noticeChoice, role, profile,
  ]);

  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
}
