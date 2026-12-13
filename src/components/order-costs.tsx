// What an order is made of: items, coupon and delivery. Shown the same way in the cart, at checkout,
// on the customer's order and on the bill. Also the notes about the store's own rules.
import { Banner, Row, Txt } from '@/components/ui/kit';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { isOpen } from '@/lib/store/rules';

// The rows above the total. Nothing is shown when there is only an item total.
export function OrderCosts({
  subtotal,
  discount,
  delivery,
  coupon,
  showFree = false,
}: {
  subtotal: number;
  discount: number;
  delivery: number;
  coupon?: string | null;
  showFree?: boolean; // say "Free" instead of leaving delivery out
}) {
  const { t } = useLanguage();
  if (discount === 0 && delivery === 0 && !showFree) return null;
  const line = (label: string, value: string, good = false) => (
    <Row>
      <Txt variant="small" tone="muted">
        {label}
      </Txt>
      <Txt variant="small" tone={good ? 'primary' : 'text'}>
        {value}
      </Txt>
    </Row>
  );
  return (
    <>
      {line('Item total', rs(subtotal))}
      {discount > 0 ? line(coupon ? t('Coupon {code}', { code: coupon }) : 'Discount', `− ${rs(discount)}`, true) : null}
      {delivery > 0 ? line('Delivery', rs(delivery)) : showFree ? line('Delivery', 'Free', true) : null}
    </>
  );
}

// In the cart and at checkout: why an order cannot be placed yet, or when it will come.
export function StoreRulesNotice() {
  const { t } = useLanguage();
  const { rules } = useOperations();
  const { toMinimum, toFreeDelivery } = useCart();
  const open = isOpen(rules);
  return (
    <>
      {open ? null : (
        <Banner title={t('The store opens at {time}', { time: rules.opensAt })} tone={rules.ordersWhenClosed ? 'info' : 'warning'}>
          {rules.ordersWhenClosed
            ? 'You can order now. We will deliver after we open.'
            : 'Your cart is kept. Please order during opening hours.'}
        </Banner>
      )}
      {toMinimum > 0 ? (
        <Banner title={t('The smallest order is {amount}', { amount: rs(rules.minimumOrder) })} tone="warning">
          {t('Add {amount} more to order.', { amount: rs(toMinimum) })}
        </Banner>
      ) : toFreeDelivery > 0 ? (
        <Banner>{t('Add {amount} more for free delivery.', { amount: rs(toFreeDelivery) })}</Banner>
      ) : null}
    </>
  );
}
