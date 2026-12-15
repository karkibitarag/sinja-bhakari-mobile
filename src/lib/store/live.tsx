// The real store: reads from and writes to the Supabase database.
//
// How it works:
//   1. READ    refresh() loads what this account may see. The database decides that (row level security).
//   2. CHANGE  every change calls a database function, then loads the fresh data again.
//   3. LISTEN  when another phone changes something, the database tells us and we refresh.
import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import { products as shipped, type Product } from '@/data/mock';
import { when } from '@/lib/format';
import { useSession } from '@/lib/session';
import { OperationsContext } from '@/lib/store/context';
import { toStoreError } from '@/lib/store/errors';
import { noRules } from '@/lib/store/rules';
import type {
  BulkRequest,
  Coupon,
  Employee,
  Line,
  Notice,
  OperationsValue,
  Order,
  OrderItem,
  PickedPhoto,
  Purchase,
  StockEntry,
  StoreRules,
  Transaction,
} from '@/lib/store/types';
import { db } from '@/lib/supabase';

// The newest orders kept on the phone. Older ones stay in the database.
const MAX_ORDERS = 500;

type Data = {
  products: Product[];
  stock: Record<string, number>;
  prices: Record<string, number>;
  available: Record<string, boolean>;
  expiry: Record<string, string>;
  coupons: Coupon[];
  festival: boolean;
  orders: Order[];
  log: StockEntry[];
  purchases: Purchase[];
  bulkRequests: BulkRequest[];
  blocked: Record<string, boolean>;
  riders: string[];
  rules: StoreRules;
  rulesLoaded: boolean;
  employees: Employee[];
  notices: Notice[];
};

const empty: Data = {
  products: shipped,
  stock: {},
  prices: {},
  available: {},
  expiry: {},
  coupons: [],
  festival: false,
  orders: [],
  log: [],
  purchases: [],
  bulkRequests: [],
  blocked: {},
  riders: [],
  rules: noRules,
  rulesLoaded: false,
  employees: [],
  notices: [],
};

// ---------------------------------------------------------------- database rows -> app types

// Rows come from the database without types.
type Row = Record<string, any>;

const shippedPhotos = new Map(shipped.map((p) => [p.id, p.image]));

function toProduct(r: Row): Product {
  return {
    id: r.id,
    name: r.name,
    unit: r.unit,
    price: r.price,
    category: r.category,
    stock: r.stock,
    description: r.description,
    licensePending: r.license_pending,
    // A photo added by an admin, or else the one that ships with the app.
    image: r.image_url ? { uri: r.image_url } : shippedPhotos.get(r.id),
  };
}

function toItem(r: Row): OrderItem {
  return {
    id: r.id,
    productId: r.product_id,
    name: r.name,
    qty: r.qty,
    unit: r.unit,
    price: r.price,
    packed: r.packed,
    missing: r.missing,
  };
}

function toTransaction(r: Row): Transaction {
  return {
    id: String(r.id),
    orderNo: r.order_no,
    kind: r.kind,
    method: r.method,
    amount: r.amount,
    status: r.status,
    reference: r.reference,
    at: r.settled_at ?? r.created_at,
  };
}

function toOrder(r: Row): Order {
  return {
    no: r.no,
    channel: r.channel,
    status: r.status,
    at: r.created_at,
    placedAt: when(r.created_at),
    customer: r.customer,
    phone: r.phone,
    address: r.address,
    note: r.note,
    method: r.method,
    items: (r.order_items as Row[]).sort((a, b) => a.position - b.position).map(toItem),
    payments: (r.transactions as Row[]).map(toTransaction).sort((a, b) => b.at.localeCompare(a.at)),
    discountPercent: r.discount_percent,
    deliveryCharge: r.delivery_charge,
    couponCode: r.coupon_code ?? undefined,
    substitute: r.substitute,
    billNo: r.bill_no ?? undefined,
    billedAt: r.billed_at ?? undefined,
    rider: r.rider ?? undefined,
    proof: r.proof ?? undefined,
    proofPhoto: r.proof_photo ?? undefined,
    failReason: r.fail_reason ?? undefined,
    cancelReason: r.cancel_reason ?? undefined,
    restocked: r.restocked ?? false,
  };
}

function toRules(r: Row | undefined): StoreRules {
  if (!r) return noRules;
  return {
    deliveryCharge: r.delivery_charge,
    freeDeliveryFrom: r.free_delivery_from,
    minimumOrder: r.minimum_order,
    opensAt: (r.opens_at ?? '').slice(0, 5), // "07:00:00" -> "07:00"
    closesAt: (r.closes_at ?? '').slice(0, 5),
    ordersWhenClosed: r.orders_when_closed,
    autoEsewa: r.auto_esewa,
    autoKhalti: r.auto_khalti,
  };
}

// ---------------------------------------------------------------- reading

// Runs a query and gives back its rows, or throws.
async function rows(query: PromiseLike<{ data: unknown; error: unknown }>): Promise<Row[]> {
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Row[];
}

async function loadAll(role: 'guest' | 'customer' | 'staff' | 'admin' | null): Promise<Data> {
  const employee = role === 'staff' || role === 'admin';
  const signedIn = employee || role === 'customer';
  const none = Promise.resolve([] as Row[]);

  const [products, coupons, settings, orders, log, purchases, bulk, blocked, team, notices] = await Promise.all([
    // Everyone, also before sign-in
    rows(db().from('products').select('*').order('created_at').order('name')),
    rows(db().from('coupons').select('code, percent, active').order('created_at', { ascending: false })),
    rows(db().from('store_settings').select('*')),
    // Customers get their own orders here, employees get everyone's
    signedIn
      ? rows(
          db()
            .from('orders')
            .select('*, order_items(*), transactions(*)')
            .order('created_at', { ascending: false })
            .limit(MAX_ORDERS),
        )
      : none,
    // Employees only
    employee ? rows(db().from('stock_log').select('*').order('id', { ascending: false }).limit(50)) : none,
    role === 'admin' ? rows(db().from('purchases').select('*').order('id', { ascending: false }).limit(100)) : none,
    employee ? rows(db().from('bulk_requests').select('*').order('id', { ascending: false }).limit(100)) : none,
    employee ? rows(db().from('profiles').select('id').eq('blocked', true)) : none,
    employee ? rows(db().from('profiles').select('id, name, email, role').in('role', ['staff', 'admin']).order('name')) : none,
    // Everyone who is signed in gets only their own
    signedIn ? rows(db().from('notices').select('*').order('id', { ascending: false }).limit(50)) : none,
  ]);

  const column = (name: string) => Object.fromEntries(products.map((p) => [p.id, p[name]]));
  const blockedIds = new Set(blocked.map((p) => p.id));

  return {
    products: products.map(toProduct),
    stock: column('stock'),
    prices: column('price'),
    available: column('on_sale'),
    expiry: Object.fromEntries(products.filter((p) => p.expiry).map((p) => [p.id, p.expiry])),
    coupons: coupons as Coupon[],
    festival: settings[0]?.festival ?? false,
    orders: orders.map(toOrder),
    log: log.map((r) => ({
      id: String(r.id),
      at: when(r.at),
      productName: r.product_name,
      before: r.before,
      after: r.after,
      reason: r.reason,
      note: r.note,
    })),
    purchases: purchases.map((r) => ({
      id: `PO-${r.id}`,
      supplier: r.supplier,
      productId: r.product_id,
      qty: r.qty,
      status: r.status,
      date: when(r.created_at),
    })),
    bulkRequests: bulk.map((r) => ({
      id: `BR-${r.id}`,
      date: when(r.created_at),
      name: r.name,
      phone: r.phone,
      detail: r.detail,
      neededBy: r.needed_by,
    })),
    blocked: Object.fromEntries(orders.filter((o) => blockedIds.has(o.customer_id)).map((o) => [o.phone, true])),
    riders: [...new Set(team.filter((p) => p.role === 'staff').map((p) => p.name || p.email).filter(Boolean))],
    rules: toRules(settings[0]),
    rulesLoaded: settings.length > 0,
    employees: team.map((p) => ({ id: p.id, name: p.name, email: p.email ?? '', role: p.role })),
    notices: notices.map((n) => ({
      id: String(n.id),
      kind: n.kind,
      vars: n.vars,
      orderNo: n.order_no ?? undefined,
      at: n.created_at,
      seen: n.seen,
    })),
  };
}

// ---------------------------------------------------------------- the provider

// Calls one database function. Its checks (role, stock, price, step) run on the server.
async function call(name: string, args: Row): Promise<unknown> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw error;
  return data;
}

// Calls one server function (supabase/functions). It answers with an error code, or with what was asked.
async function ask(name: string, body: Row): Promise<Row> {
  const { data, error } = await db().functions.invoke(name, { body });
  if (error) throw toStoreError('no_function');
  if (data?.error) throw new Error(data.error);
  return data ?? {};
}

// Stores a photo and gives back where it is.
async function store(bucket: string, folder: string, photo: PickedPhoto): Promise<string> {
  const file = await (await fetch(photo.uri)).arrayBuffer();
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${photo.type.split('/')[1] ?? 'jpg'}`;
  const path = folder + name;
  const { error } = await db().storage.from(bucket).upload(path, file, { contentType: photo.type });
  if (error) throw error;
  return path;
}

// Product photos are public, so the shop can show them to everyone.
async function uploadPhoto(photo: PickedPhoto): Promise<string> {
  const path = await store('product-photos', '', photo);
  return db().storage.from('product-photos').getPublicUrl(path).data.publicUrl;
}

const toItems = (lines: Line[]) => lines.filter((l) => l.qty > 0).map((l) => ({ product_id: l.productId, qty: l.qty }));

export function LiveOperationsProvider({ children }: PropsWithChildren) {
  const { role, userId, account, reloadAccount } = useSession();
  const [data, setData] = useState<Data>(empty);
  // Whose data is loaded. Until it matches who is signed in, the screens are still loading.
  const who = `${role}-${userId}`;
  const [loadedFor, setLoadedFor] = useState('');
  const loading = loadedFor !== who;
  const [problem, setProblem] = useState<string | null>(null);
  const turn = useRef(0);

  // READ. Only the newest load may update the screen, so a slow old answer cannot replace a new one.
  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const next = await loadAll(role);
      if (mine === turn.current) setData(next);
    } catch (error) {
      if (mine === turn.current) setProblem(toStoreError(error).text);
    } finally {
      if (mine === turn.current) setLoadedFor(who);
    }
  }, [role, who]);

  // LISTEN. Changes often come in groups, so wait a moment and load once.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void refresh(), 300);
    };
    const channel = db().channel(`store-${userId ?? 'guest'}`);
    const tables = ['orders', 'order_items', 'transactions', 'products', 'store_settings', 'bulk_requests', 'notices'];
    // Admin screens: what another admin adds or changes shows up here at once too.
    if (role === 'admin') tables.push('purchases', 'coupons', 'stock_log', 'profiles');
    for (const table of tables) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, soon);
    }
    channel.subscribe();
    void (async () => {
      // Someone else may have signed in: forget the last person's orders at once.
      setData(({ products, stock, prices, available }) => ({ ...empty, products, stock, prices, available }));
      await refresh();
    })();
    return () => {
      clearTimeout(timer);
      void db().removeChannel(channel);
    };
  }, [refresh, userId, role]);

  const value = useMemo<OperationsValue>(() => {
    // CHANGE. Do it, then show the result. If it is refused, say why and load what is really there.
    const change = (work: () => PromiseLike<unknown>) => {
      void (async () => {
        try {
          await work();
        } catch (error) {
          const why = toStoreError(error);
          setProblem(why.text.split('{name}').join(why.vars.name));
        }
        await refresh();
      })();
    };
    const run = (name: string, args: Row) => change(() => call(name, args));
    const write = (query: PromiseLike<{ data: unknown; error: unknown }>) => change(() => rows(query));
    // CHANGE, for a screen that waits: it throws why the change was refused, and the screen shows it there.
    const act = async (work: () => PromiseLike<unknown>) => {
      try {
        await work();
      } catch (error) {
        void refresh();
        throw toStoreError(error);
      }
      await refresh();
    };

    const findProduct = (id: string) => data.products.find((p) => p.id === id);

    return {
      ...data,
      findProduct,
      loading,
      refresh,
      problem,
      clearProblem: () => setProblem(null),

      // Shop
      findOrder: (no) => data.orders.find((o) => o.no === no),
      priceOf: (id) => data.prices[id] ?? findProduct(id)?.price ?? 0,
      isOnSale: (id) => {
        const p = findProduct(id);
        if (!p || p.licensePending) return false;
        // Before the first load the stock is not known yet. The server checks it again when the order is placed.
        return loading || (data.available[id] === true && (data.stock[id] ?? 0) > 0);
      },

      // Orders
      placeOrder: async (input) => {
        try {
          const no = await call('place_order', {
            p_items: toItems(input.lines),
            p_method: input.method,
            p_note: input.note,
            p_coupon: input.couponCode ?? null,
            p_substitute: input.substitute,
            p_reference: input.reference ?? '',
          });
          await refresh();
          return no as string;
        } catch (error) {
          void refresh();
          throw toStoreError(error);
        }
      },
      counterSale: async (input) => {
        try {
          const no = await call('counter_sale', {
            p_items: toItems(input.lines),
            p_method: input.method,
            p_customer: input.customer,
            p_phone: input.phone,
            p_reference: input.reference,
          });
          await refresh();
          return no as string;
        } catch (error) {
          void refresh();
          throw toStoreError(error);
        }
      },

      // Packing and delivery
      setItemPacked: (no, item, packed) => run('set_item_packed', { p_no: no, p_item: item, p_packed: packed }),
      reportMissing: (no, item) => run('report_missing', { p_no: no, p_item: item }),
      markPacked: (no) => run('mark_packed', { p_no: no }),
      assignRider: (no, rider) => run('assign_rider', { p_no: no, p_rider: rider }),
      startDelivery: (no) => run('start_delivery', { p_no: no }),
      // The photo is stored first, so a delivery is never marked with a photo that did not arrive.
      markDelivered: async (no, proof, photo) => {
        try {
          const path = proof === 'Photo' && photo ? await store('delivery-photos', `${no}/`, photo) : null;
          await call('mark_delivered', { p_no: no, p_proof: proof, p_photo: path });
        } catch (error) {
          throw toStoreError(error);
        }
        await refresh();
      },
      deliveryPhoto: async (order) => {
        if (!order.proofPhoto) return null;
        const { data: link } = await db().storage.from('delivery-photos').createSignedUrl(order.proofPhoto, 600);
        return link?.signedUrl ?? null;
      },
      markFailed: (no, reason) => run('mark_failed', { p_no: no, p_reason: reason }),
      reschedule: (no) => run('reschedule', { p_no: no }),

      // Admin: orders and payments
      setItemQty: (no, item, qty) => run('set_item_qty', { p_no: no, p_item: item, p_qty: qty }),
      cancelOrder: (no, reason) => act(() => call('cancel_order', { p_no: no, p_reason: reason })),
      settlePayment: (id, received) => act(() => call('settle_payment', { p_id: Number(id), p_received: received })),
      recordPayment: (no, method, reference) =>
        act(() => call('record_payment', { p_no: no, p_method: method, p_reference: reference })),
      recordRefund: (no, amount, method, reference, restock) =>
        act(() =>
          call('record_refund', { p_no: no, p_amount: amount, p_method: method, p_reference: reference, p_restock: restock }),
        ),

      // Stock and products
      adjustStock: (id, count, reason, note) =>
        run('adjust_stock', { p_product: id, p_count: count, p_reason: reason, p_note: note }),
      addProduct: async (details, stock) => {
        try {
          await call('add_product', {
            p_name: details.name,
            p_unit: details.unit,
            p_category: details.category,
            p_price: details.price,
            p_stock: stock,
            p_description: details.description,
            p_image_url: details.photo ? await uploadPhoto(details.photo) : null,
            p_expiry: details.expiry || null,
          });
        } catch (error) {
          throw toStoreError(error);
        }
        await refresh();
      },
      saveProduct: async (id, { photo, expiry, ...rest }) => {
        try {
          const image = photo ? { image_url: await uploadPhoto(photo) } : {};
          await rows(db().from('products').update({ ...rest, ...image, expiry: expiry || null }).eq('id', id));
        } catch (error) {
          throw toStoreError(error);
        }
        await refresh();
      },
      setAvailable: (id, on) => write(db().from('products').update({ on_sale: on }).eq('id', id)),
      addPurchase: (supplier, productId, qty) =>
        act(async () => {
          if (!findProduct(productId) || !Number.isInteger(qty) || qty < 1 || qty > 100000) throw toStoreError('bad_purchase');
          await rows(db().from('purchases').insert({ supplier, product_id: productId, qty }));
        }),
      receivePurchase: (id) => run('receive_purchase', { p_id: Number(id.replace('PO-', '')) }),

      // Customers and offers
      setBlocked: (phone, on) => act(() => call('set_blocked', { p_phone: phone, p_on: on })),
      addCoupon: (code, percent) =>
        act(async () => {
          const upper = code.trim().toUpperCase();
          if (data.coupons.some((c) => c.code === upper)) throw toStoreError('coupon_exists');
          const { error } = await db().from('coupons').insert({ code: upper, percent });
          // 23505: another admin added the same code a moment ago
          if (error) throw (error as { code?: string }).code === '23505' ? toStoreError('coupon_exists') : error;
        }),
      toggleCoupon: (code) => {
        const now = data.coupons.find((c) => c.code === code);
        if (now) write(db().from('coupons').update({ active: !now.active }).eq('code', code));
      },
      setFestival: (on) => write(db().from('store_settings').update({ festival: on }).eq('id', 1)),
      addBulkRequest: ({ neededBy, ...rest }) =>
        write(db().from('bulk_requests').insert({ ...rest, needed_by: neededBy })),

      // The store's rules
      saveRules: async (next) => {
        try {
          // A wallet can be switched on only when its merchant keys are on the server.
          if (next.autoEsewa && !data.rules.autoEsewa) await ask('wallet', { do: 'ready', wallet: 'esewa' });
          if (next.autoKhalti && !data.rules.autoKhalti) await ask('wallet', { do: 'ready', wallet: 'khalti' });
          await rows(
            db()
              .from('store_settings')
              .update({
                delivery_charge: next.deliveryCharge,
                free_delivery_from: next.freeDeliveryFrom,
                minimum_order: next.minimumOrder,
                opens_at: next.opensAt || null,
                closes_at: next.closesAt || null,
                orders_when_closed: next.ordersWhenClosed,
                auto_esewa: next.autoEsewa,
                auto_khalti: next.autoKhalti,
              })
              .eq('id', 1),
          );
        } catch (error) {
          throw toStoreError(error);
        }
        await refresh();
      },

      // Employees
      addEmployee: async (email, name, newRole) => {
        try {
          const same = data.employees.find((e) => e.email.toLowerCase() === email.trim().toLowerCase());
          if (same) throw toStoreError(`already_employee:${same.email}`);
          const person = { p_email: email, p_name: name, p_role: newRole };
          const { error } = await db().rpc('add_employee', person);
          // No account with this email yet: the server function makes one.
          if (error?.message === 'no_account') await ask('add-employee', { email, name, role: newRole });
          else if (error) throw error;
        } catch (error) {
          throw toStoreError(error);
        }
        await refresh();
      },
      setEmployeeRole: (id, next) => act(() => call('set_employee_role', { p_id: id, p_role: next })),

      // Notifications
      markNoticesSeen: () => {
        if (data.notices.some((n) => !n.seen)) write(db().from('notices').update({ seen: true }).eq('seen', false));
      },
      noticeChoice: {
        orders: account?.notify_orders ?? true,
        stock: account?.notify_stock ?? true,
        deliveries: account?.notify_deliveries ?? true,
      },
      setNoticeChoice: (choice) =>
        change(async () => {
          const columns = { notify_orders: choice.orders, notify_stock: choice.stock, notify_deliveries: choice.deliveries };
          await rows(db().from('profiles').update(columns).eq('id', userId ?? ''));
          await reloadAccount();
        }),

      // Wallets
      startWallet: async (no, wallet, returnTo) => {
        try {
          return (await ask('wallet', { do: 'start', order: no, wallet, returnTo })).url;
        } catch (error) {
          throw toStoreError(error);
        }
      },
      // Quiet when it does not work: the payment stays open and is asked about again next time.
      checkWallets: async () => {
        await ask('wallet', { do: 'check' }).catch(() => {});
        await refresh();
      },
    };
  }, [data, loading, problem, refresh, account, userId, reloadAccount]);

  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
}
