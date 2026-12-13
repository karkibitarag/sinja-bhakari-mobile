// What the store's own rules mean: delivery charge, smallest order and opening hours.
// An admin sets them on the "Store rules" screen. The server checks them again when an order is placed
// (place_order in supabase/migrations/20261213000300_store_rules.sql). Change both together.
import type { StoreRules } from '@/lib/store/types';

// At this count or lower a product is low on stock. The database uses the same number (stock_notices).
export const LOW_STOCK = 3;

// Until the store has decided, nothing is charged or refused.
export const noRules: StoreRules = {
  deliveryCharge: 0,
  freeDeliveryFrom: 0,
  minimumOrder: 0,
  opensAt: '',
  closesAt: '',
  ordersWhenClosed: true,
  autoEsewa: false,
  autoKhalti: false,
};

// `items` is what the customer pays for the items, after any coupon.
export function deliveryFor(rules: StoreRules, items: number): number {
  if (items <= 0) return 0;
  return rules.freeDeliveryFrom > 0 && items >= rules.freeDeliveryFrom ? 0 : rules.deliveryCharge;
}

// Now in Nepal as "14:05", whatever the clock of this phone is set to. Nepal is 5 hours 45 minutes ahead of UTC.
export function nepalTime(now = new Date()): string {
  return new Date(now.getTime() + 345 * 60000).toISOString().slice(11, 16);
}

export function isOpen(rules: StoreRules, time = nepalTime()): boolean {
  if (rules.opensAt === '') return true;
  return rules.opensAt < rules.closesAt
    ? time >= rules.opensAt && time < rules.closesAt
    : time >= rules.opensAt || time < rules.closesAt; // open past midnight
}

// Payments to this method are confirmed by the wallet itself, so nobody types a code.
export function isAutomatic(rules: StoreRules, method: string): method is 'esewa' | 'khalti' {
  return (method === 'esewa' && rules.autoEsewa) || (method === 'khalti' && rules.autoKhalti);
}
