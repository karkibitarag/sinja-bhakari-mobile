// The words of every notification, in English and Nepali.
// Used in two places: the app (src/components/notices.tsx) and the push messages (supabase/functions/push).
// The kinds are written by the database, in supabase/migrations/20261213000300_store_rules.sql.

export type NoticeVars = Record<string, string | number | null>;

const words = {
  // Employees
  new_order: ['New order {no}', '{name} has ordered. Pack it when you are ready.', 'नयाँ अर्डर {no}', '{name} ले अर्डर गर्नुभयो। तयार भएपछि प्याक गर्नुहोस्।'],
  payment_to_check: ['Payment to check', 'Rs. {amount} for order {no}. Look for it in the store account.', 'भुक्तानी जाँच्नुहोस्', 'अर्डर {no} को रु. {amount}। स्टोरको खातामा हेर्नुहोस्।'],
  low_stock: ['Low stock', '{name}: {count} left.', 'स्टक कम छ', '{name}: {count} बाँकी।'],
  delivery_done: ['Order {no} delivered', 'The customer has received it.', 'अर्डर {no} डेलिभर भयो', 'ग्राहकले सामान पाउनुभयो।'],
  delivery_failed: ['Order {no} not delivered', '{reason}. Call the customer to arrange a new time.', 'अर्डर {no} डेलिभर भएन', '{reason}। नयाँ समय मिलाउन ग्राहकलाई फोन गर्नुहोस्।'],
  // Customers
  order_packed: ['Your order is packed', 'Order {no} is ready and will leave soon.', 'तपाईंको अर्डर प्याक भयो', 'अर्डर {no} तयार छ, छिट्टै पठाइनेछ।'],
  order_out: ['Your order is on the way', 'Order {no} has left the store.', 'तपाईंको अर्डर बाटोमा छ', 'अर्डर {no} स्टोरबाट निस्कियो।'],
  order_delivered: ['Order delivered', 'Order {no} has arrived. Thank you for shopping with us.', 'अर्डर डेलिभर भयो', 'अर्डर {no} आइपुग्यो। किनमेल गर्नुभएकोमा धन्यवाद।'],
  order_failed: ['We could not deliver your order', 'Order {no}. We will call you to arrange a new time.', 'तपाईंको अर्डर डेलिभर गर्न सकिएन', 'अर्डर {no}। नयाँ समय मिलाउन हामी फोन गर्नेछौं।'],
  order_cancelled: ['Order cancelled', 'Order {no} was cancelled. Call the store if you have a question.', 'अर्डर रद्द भयो', 'अर्डर {no} रद्द भयो। केही सोध्नुपरे स्टोरमा फोन गर्नुहोस्।'],
  payment_received: ['Payment received', 'We received Rs. {amount} for order {no}. Thank you.', 'भुक्तानी प्राप्त भयो', 'अर्डर {no} को रु. {amount} पायौं। धन्यवाद।'],
  payment_not_found: ['We did not find your payment', 'Order {no}. Please call the store, or pay in cash at the door.', 'तपाईंको भुक्तानी भेटिएन', 'अर्डर {no}। स्टोरमा फोन गर्नुहोस् वा सामान पाउँदा नगद तिर्नुहोस्।'],
} as const;

export type NoticeKind = keyof typeof words;

// `say` translates a value that is itself a fixed text, such as the reason of a failed delivery.
export function noticeText(kind: string, vars: NoticeVars, lang: 'en' | 'ne', say: (text: string) => string = (text) => text) {
  const text = words[kind as NoticeKind];
  if (!text) return null; // a newer kind than this version of the app knows
  const fill = (line: string) => line.replace(/\{(\w+)\}/g, (_, name) => say(String(vars[name] ?? '')));
  const [title, body] = lang === 'ne' ? [text[2], text[3]] : [text[0], text[1]];
  return { title: fill(title), body: fill(body) };
}
