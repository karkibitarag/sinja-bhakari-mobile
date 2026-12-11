// Shopping cart kept in memory for the interface stage.
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type CartLine = { productId: string; qty: number };

type CartValue = {
  lines: CartLine[];
  count: number;
  add: (productId: string) => void;
  setQty: (productId: string, qty: number) => void;
};

const CartContext = createContext<CartValue>({
  lines: [],
  count: 0,
  add: () => {},
  setQty: () => {},
});

export function CartProvider({ children }: PropsWithChildren) {
  const [lines, setLines] = useState<CartLine[]>([]);

  const value = useMemo<CartValue>(() => {
    const count = lines.reduce((sum, line) => sum + line.qty, 0);
    return {
      lines,
      count,
      add: (productId) =>
        setLines((current) => {
          const existing = current.find((l) => l.productId === productId);
          if (existing) {
            return current.map((l) =>
              l.productId === productId ? { ...l, qty: l.qty + 1 } : l,
            );
          }
          return [...current, { productId, qty: 1 }];
        }),
      setQty: (productId, qty) =>
        setLines((current) =>
          qty <= 0
            ? current.filter((l) => l.productId !== productId)
            : current.map((l) => (l.productId === productId ? { ...l, qty } : l)),
        ),
    };
  }, [lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  return useContext(CartContext);
}
