// Turns an order into a bill on paper: print it, or save it as a PDF from the print window.
import * as Print from 'expo-print';
import { Platform } from 'react-native';

import { STORE_ADDRESS, STORE_NAME, STORE_PAN, STORE_PHONE } from '@/constants/store';
import { balanceDue, billLabel, orderDiscount, orderPaid, orderSubtotal, orderTotal, paymentState } from '@/lib/billing';
import { rs } from '@/lib/format';
import type { Order } from '@/lib/operations';

type Translate = (text: string) => string;

// Names and notes are typed by customers, so they must never be read as HTML.
function safe(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function billHtml(order: Order, t: Translate): string {
  const row = (label: string, value: string, strong = false) =>
    `<tr class="${strong ? 'strong' : ''}"><td colspan="3">${safe(t(label))}</td><td>${safe(value)}</td></tr>`;
  const items = order.items
    .filter((i) => !i.missing)
    .map((i) => `<tr><td>${safe(i.name)}<br><small>${safe(i.unit)}</small></td><td>${i.qty}</td><td>${rs(i.price)}</td><td>${rs(i.price * i.qty)}</td></tr>`)
    .join('');
  const date = new Date(order.billedAt ?? order.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  const due = balanceDue(order);

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${order.billNo ? billLabel(order.billNo) : order.no}</title><style>
    body { font: 14px/1.5 sans-serif; color: #14181a; max-width: 480px; margin: 24px auto; padding: 0 16px; }
    h1 { font-size: 20px; margin: 0; } p { margin: 0; } .top { text-align: center; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { text-align: right; padding: 6px 0; border-bottom: 1px solid #e5e8ef; vertical-align: top; }
    th:first-child, td:first-child { text-align: left; } small { color: #616975; } .strong td { font-weight: 700; }
  </style></head><body>
    <div class="top"><h1>${safe(STORE_NAME)}</h1><p>${safe(STORE_ADDRESS)} · ${safe(STORE_PHONE)}</p>
    ${STORE_PAN ? `<p>PAN ${safe(STORE_PAN)}</p>` : ''}</div>
    <p><b>${safe(t('Bill'))} ${order.billNo ? billLabel(order.billNo) : '-'}</b> · ${order.no}</p>
    <p>${safe(date)}</p>
    <p>${safe(t(order.customer))}${order.phone ? ` · ${safe(order.phone)}` : ''}</p>
    ${order.address ? `<p>${safe(order.address)}</p>` : ''}
    <table><tr><th>${safe(t('Item'))}</th><th>${safe(t('Qty'))}</th><th>${safe(t('Price'))}</th><th>${safe(t('Amount'))}</th></tr>
    ${items}
    ${row('Item total', rs(orderSubtotal(order)))}
    ${orderDiscount(order) > 0 ? row('Discount', `- ${rs(orderDiscount(order))}`) : ''}
    ${order.deliveryCharge > 0 ? row('Delivery', rs(order.deliveryCharge)) : ''}
    ${row('checkout.total', rs(orderTotal(order)), true)}
    ${row('Paid', rs(orderPaid(order)))}
    ${due > 0 ? row('Still to pay', rs(due), true) : ''}</table>
    <p>${safe(t('Payment'))}: ${safe(t(paymentState(order)))}</p>
  </body></html>`;
}

export async function printBill(order: Order, t: Translate): Promise<void> {
  const html = billHtml(order, t);
  if (Platform.OS !== 'web') {
    await Print.printAsync({ html });
    return;
  }
  // In a browser expo-print would print the whole page, so print the bill from a hidden frame instead.
  const frame = document.createElement('iframe');
  frame.style.display = 'none';
  frame.srcdoc = html;
  frame.onload = () => {
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60000);
  };
  document.body.appendChild(frame);
}
