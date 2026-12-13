// The one place screens get orders, payments, stock and prices from: const { orders } = useOperations();
//
// Behind it there are two versions with the same functions:
//   store/demo.tsx  sample data in memory, used until the backend is set up
//   store/live.tsx  the real store database (Supabase)
// Screens never need to know which one is running.
import { type PropsWithChildren } from 'react';

import { DemoOperationsProvider } from '@/lib/store/demo';
import { LiveOperationsProvider } from '@/lib/store/live';
import { isLive } from '@/lib/supabase';

export { useOperations } from '@/lib/store/context';
export { LOW_STOCK } from '@/lib/store/rules';
export type * from '@/lib/store/types';

// ---------------------------------------------------------------- fixed lists used on the staff and admin screens

export const EXPIRY_WARNING_DAYS = 7;
export const failReasons = ['Customer not answering', 'Wrong address', 'Customer refused', 'Shop closed'];
export const adjustReasons = ['Received new stock', 'Counted at closing', 'Damaged or expired', 'Correction'];
export const cancelReasons = ['Customer asked to cancel', 'Item not available', 'Duplicate order', 'Other'];

export function OperationsProvider({ children }: PropsWithChildren) {
  return isLive ? (
    <LiveOperationsProvider>{children}</LiveOperationsProvider>
  ) : (
    <DemoOperationsProvider>{children}</DemoOperationsProvider>
  );
}
