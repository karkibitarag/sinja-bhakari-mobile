// The shopping cart. It is saved on this phone, so it is still there after the app is closed.
// Prices, stock and coupons come from the store, so admin changes apply here at once.
// The totals here are for showing. The server works them out again when the order is placed.
import '@/lib/storage';

import { createContext, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import { useOperations, type Substitute } from '@/lib/operations';
import { deliveryFor } from '@/lib/store/rules';
import { isLive } from '@/lib/supabase';

export type CartLine = { productId: string; qty: number };

type CartValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  discount: number;
  delivery: number; // delivery charge, from the store's rules
  total: number; // amount the customer pays, after any coupon and with delivery
  toMinimum: number; // how much is missing for the smallest order, or 0
  toFreeDelivery: number; // how much is missing for free delivery, or 0
  couponCode: string | null;
  applyCoupon: (code: string) => boolean;
  clearCoupon: () => void;
  substitute: Substitute;
  setSubstitute: (choice: Substitute) => void;
  note: string; // for the rider, kept while the customer moves between checkout and payment
  setNote: (note: string) => void;
  hasUnavailable: boolean;
  isAvailable: (productId: string) => boolean;
  qtyOf: (productId: string) => number;
  add: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue>({
  lines: [],
  count: 0,
  subtotal: 0,
  discount: 0,
  delivery: 0,
  total: 0,
  toMinimum: 0,
  toFreeDelivery: 0,
  couponCode: null,
  applyCoupon: () => false,
  clearCoupon: () => {},
  substitute: 'replace',
  setSubstitute: () => {},
  note: '',
  setNote: () => {},
  hasUnavailable: false,
  isAvailable: () => true,
  qtyOf: () => 0,
  add: () => {},
  setQty: () => {},
  clear: () => {},
});

// The demo starts with something in the cart. A real customer starts with an empty one.
const startLines: CartLine[] = isLive
  ? []
  : [
      { productId: 'p-tomato', qty: 2 },
      { productId: 'p-potato', qty: 1 },
    ];

const CART_KEY = 'cart';

// The saved cart, or null when there is none. Anything that does not look like a cart line is left out.
function readCart(): CartLine[] | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(CART_KEY) ?? 'null');
    if (!Array.isArray(saved)) return null;
    return saved.filter((l): l is CartLine => typeof l?.productId === 'string' && Number.isInteger(l?.qty) && l.qty > 0);
  } catch {
    return null;
  }
}

export function CartProvider({ children }: PropsWithChildren) {
  const { findProduct, priceOf, isOnSale, coupons, stock, rules } = useOperations();
  const [lines, setLines] = useState<CartLine[]>(startLines);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [substitute, setSubstitute] = useState<Substitute>('replace');
  const [note, setNote] = useState('');
  const opened = useRef(false);

  // Open the saved cart once, then save every change.
  useEffect(() => {
    if (!opened.current) {
      opened.current = true;
      const saved = readCart();
      // Products added in the demo are gone after a restart, so their lines are dropped.
      if (saved) setLines(saved.filter((l) => isLive || findProduct(l.productId)));
      return;
    }
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(lines));
    } catch {
      // Storage can be turned off in a private browser window. The cart then lasts until the app closes.
    }
  }, [lines, findProduct]);

  const value = useMemo<CartValue>(() => {
    // Never more in the cart than on the shelf.
    const cap = (productId: string, qty: number) => Math.min(qty, stock[productId] ?? qty);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    // Only items that are on sale count towards the total.
    const subtotal = lines
      .filter((l) => isOnSale(l.productId))
      .reduce((sum, line) => sum + priceOf(line.productId) * line.qty, 0);
    // A coupon counts only while it is active in the admin screen.
    const coupon = couponCode ? coupons.find((c) => c.code === couponCode && c.active) : undefined;
    const discount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
    const items = subtotal - discount;
    const delivery = deliveryFor(rules, items);
    return {
      lines,
      count,
      subtotal,
      discount,
      delivery,
      total: items + delivery,
      toMinimum: Math.max(0, rules.minimumOrder - subtotal),
      toFreeDelivery: delivery > 0 && rules.freeDeliveryFrom > 0 ? rules.freeDeliveryFrom - items : 0,
      couponCode: coupon ? coupon.code : null,
      applyCoupon: (code) => {
        const found = coupons.find((c) => c.code === code.trim().toUpperCase() && c.active);
        if (!found) return false;
        setCouponCode(found.code);
        return true;
      },
      clearCoupon: () => setCouponCode(null),
      substitute,
      setSubstitute,
      note,
      setNote,
      // Also when someone else bought the last ones after this customer filled the cart.
      hasUnavailable: lines.some((l) => !isOnSale(l.productId) || cap(l.productId, l.qty) < l.qty),
      isAvailable: isOnSale,
      qtyOf: (productId) => lines.find((l) => l.productId === productId)?.qty ?? 0,
      add: (productId, qty = 1) =>
        setLines((current) => {
          const existing = current.find((l) => l.productId === productId);
          if (existing) {
            return current.map((l) =>
              l.productId === productId ? { ...l, qty: cap(productId, l.qty + qty) } : l,
            );
          }
          return [...current, { productId, qty: cap(productId, qty) }];
        }),
      setQty: (productId, qty) =>
        setLines((current) =>
          qty <= 0
            ? current.filter((l) => l.productId !== productId)
            : current.map((l) => (l.productId === productId ? { ...l, qty: cap(productId, qty) } : l)),
        ),
      clear: () => {
        setLines([]);
        setCouponCode(null);
        setNote('');
      },
    };
  }, [lines, couponCode, substitute, note, priceOf, isOnSale, coupons, stock, rules]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  return useContext(CartContext);
}
