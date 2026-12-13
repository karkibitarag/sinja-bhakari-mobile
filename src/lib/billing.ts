// All money maths in one place: what an order costs, what has been paid, and what that makes its payment status.
// The database works out the same totals itself (order_total and order_paid). Change both together.
import type { Order, PaymentMethod, Transaction } from '@/lib/store/types';

// ---------------------------------------------------------------- one order

// Items before the discount. Missing items are not charged.
export function orderSubtotal(order: Order): number {
  return order.items.filter((i) => !i.missing).reduce((sum, i) => sum + i.price * i.qty, 0);
}

export function orderDiscount(order: Order): number {
  return Math.round((orderSubtotal(order) * order.discountPercent) / 100);
}

export function orderTotal(order: Order): number {
  return orderSubtotal(order) - orderDiscount(order) + order.deliveryCharge;
}

// Money received, less money given back. Payments still being checked do not count.
export function orderPaid(order: Order): number {
  return netOf(order.payments);
}

function wasRefunded(order: Order): boolean {
  return order.payments.some((p) => p.kind === 'refund' && p.status === 'paid');
}

// Above zero: the customer still owes this. Below zero: the store owes it back.
export function balanceDue(order: Order): number {
  const total = order.status === 'Cancelled' ? 0 : orderTotal(order);
  const due = total - orderPaid(order);
  // Money given back after delivery, for example for spoiled fruit, is not owed again.
  return order.status === 'Delivered' && wasRefunded(order) ? Math.min(0, due) : due;
}

// ---------------------------------------------------------------- payment status

export type PaymentState =
  | 'Unpaid' // nothing received yet
  | 'To check' // the customer says they paid online; an admin must confirm it
  | 'Part paid'
  | 'Paid'
  | 'Refund due' // the store holds more than the order costs
  | 'Refunded' // all or part of the money was given back
  | 'No charge'; // cancelled before any payment

export function paymentState(order: Order): PaymentState {
  const due = balanceDue(order);
  if (due < 0) return 'Refund due';
  if (order.payments.some((p) => p.status === 'pending')) return 'To check';
  if (order.status === 'Cancelled') return wasRefunded(order) ? 'Refunded' : 'No charge';
  if (order.status === 'Delivered' && orderPaid(order) < orderTotal(order) && wasRefunded(order)) return 'Refunded';
  if (due === 0) return 'Paid';
  return orderPaid(order) > 0 ? 'Part paid' : 'Unpaid';
}

export const paymentTone: Record<PaymentState, 'primary' | 'neutral' | 'warning' | 'danger'> = {
  Unpaid: 'neutral',
  'To check': 'warning',
  'Part paid': 'warning',
  Paid: 'primary',
  'Refund due': 'danger',
  Refunded: 'neutral',
  'No charge': 'neutral',
};

// What the rider should take at the door. Nothing while an online payment is being checked.
export function cashToCollect(order: Order): number {
  if (order.payments.some((p) => p.status === 'pending')) return 0;
  return Math.max(0, balanceDue(order));
}

// ---------------------------------------------------------------- many transactions

export function allTransactions(orders: Order[]): Transaction[] {
  return orders.flatMap((o) => o.payments).sort((a, b) => b.at.localeCompare(a.at));
}

function netOf(list: Transaction[]): number {
  return list
    .filter((t) => t.status === 'paid')
    .reduce((sum, t) => sum + (t.kind === 'payment' ? t.amount : -t.amount), 0);
}

export function moneySummary(list: Transaction[]) {
  const sum = (keep: (t: Transaction) => boolean) => list.filter(keep).reduce((total, t) => total + t.amount, 0);
  return {
    received: sum((t) => t.kind === 'payment' && t.status === 'paid'),
    refunded: sum((t) => t.kind === 'refund' && t.status === 'paid'),
    toCheck: sum((t) => t.status === 'pending'),
    net: netOf(list),
  };
}

export const methodLabel: Record<PaymentMethod, string> = {
  cash: 'Cash',
  esewa: 'eSewa',
  khalti: 'Khalti',
  banking: 'Bank or QR',
};

export const paymentMethods = Object.keys(methodLabel) as PaymentMethod[];

// ---------------------------------------------------------------- bills

// 12 -> "B-00012"
export function billLabel(billNo: number): string {
  return `B-${String(billNo).padStart(5, '0')}`;
}
