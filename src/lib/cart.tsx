// Shopping cart kept in memory for the interface stage.
// The Figma cart shows Fresh tomatoes x2 and Potatoes x1, so the demo starts with those.
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import { findProduct } from '@/data/mock';

export type CartLine = { productId: string; qty: number };

type CartValue = {
  lines: CartLine[];
  count: number;
  total: number;
  qtyOf: (productId: string) => number;
  add: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue>({
  lines: [],
  count: 0,
  total: 0,
  qtyOf: () => 0,
  add: () => {},
  setQty: () => {},
  clear: () => {},
});

const demoLines: CartLine[] = [
  { productId: 'p-tomato', qty: 2 },
  { productId: 'p-potato', qty: 1 },
];

export function CartProvider({ children }: PropsWithChildren) {
  const [lines, setLines] = useState<CartLine[]>(demoLines);

  const value = useMemo<CartValue>(() => {
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    const total = lines.reduce((sum, line) => sum + (findProduct(line.productId)?.price ?? 0) * line.qty, 0);
    return {
      lines,
      count,
      total,
      qtyOf: (productId) => lines.find((l) => l.productId === productId)?.qty ?? 0,
      add: (productId, qty = 1) =>
        setLines((current) => {
          const existing = current.find((l) => l.productId === productId);
          if (existing) {
            return current.map((l) =>
              l.productId === productId ? { ...l, qty: l.qty + qty } : l,
            );
          }
          return [...current, { productId, qty }];
        }),
      setQty: (productId, qty) =>
        setLines((current) =>
          qty <= 0
            ? current.filter((l) => l.productId !== productId)
            : current.map((l) => (l.productId === productId ? { ...l, qty } : l)),
        ),
      clear: () => setLines([]),
    };
  }, [lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  return useContext(CartContext);
}
