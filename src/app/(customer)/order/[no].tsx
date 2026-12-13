import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DeliveryPhoto } from '@/components/delivery-photo';
import { OrderCosts } from '@/components/order-costs';
import { AppBar, Button, Card, Pill, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import { balanceDue, billLabel, methodLabel, orderDiscount, orderSubtotal, orderTotal, paymentState, paymentTone } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations, type OrderStatus } from '@/lib/operations';
import { toStoreError } from '@/lib/store/errors';
import { isAutomatic } from '@/lib/store/rules';
import { payWithWallet } from '@/lib/wallet';

const steps: OrderStatus[] = ['New', 'Packed', 'Out for delivery', 'Delivered'];
const stepLabels = ['Order placed', 'Packed', 'Out for delivery', 'Delivered'];

// Live tracking: the status is read from the shared order list, so it moves as staff update it.
export default function OrderTrackingScreen() {
  const t = useTokens();
  const router = useRouter();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const { t: tl } = useLanguage();
  const { findOrder, rules, startWallet, checkWallets } = useOperations();
  const order = findOrder(no);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  // An order paid by a wallet that confirms by itself can be paid, or tried again, from here.
  const wallet = order && isAutomatic(rules, order.method) ? order.method : null;
  const state = order ? paymentState(order) : null;
  const canPay = wallet !== null && order?.status !== 'Cancelled' && (state === 'Unpaid' || state === 'Part paid');

  // Back from the wallet, or the app was closed before it came back: ask whether the money arrived.
  useEffect(() => {
    if (canPay) void checkWallets();
    // Once, when the order opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canPay]);

  const pay = async () => {
    if (!wallet) return;
    setPaying(true);
    setError('');
    try {
      await payWithWallet(no, wallet, { startWallet, checkWallets });
    } catch (problem) {
      const why = toStoreError(problem);
      setError(tl(why.text, why.vars));
    }
    setPaying(false);
  };

  if (!order) {
    return (
      <Screen>
        <AppBar title={no} onBack={() => router.replace('/orders')} />
        <Txt variant="body">We could not find this order.</Txt>
      </Screen>
    );
  }

  const payment = paymentState(order);
  const failed = order.status === 'Failed';
  const current = failed ? steps.indexOf('Out for delivery') : steps.indexOf(order.status);
  const missing = order.items.filter((i) => i.missing);

  return (
    <Screen scroll>
      {/* Back goes to the orders list, not to the checkout screens the order came from. */}
      <AppBar title={order.no} onBack={() => router.replace('/orders')} />

      <Card style={styles.steps}>
        {stepLabels.map((label, index) => {
          const done = index <= current;
          return (
            <Row key={label}>
              <View style={styles.stepLeft}>
                <View style={[styles.dot, { backgroundColor: done ? t.primary : t.backgroundSelected }]} />
                {index < stepLabels.length - 1 ? (
                  <View style={[styles.line, { backgroundColor: index < current ? t.primary : t.border }]} />
                ) : null}
              </View>
              <Txt variant="label" tone={done ? 'text' : 'muted'} style={styles.stepLabel}>
                {label}
              </Txt>
              {index === current && !failed && order.status !== 'Delivered' ? <Pill label="Now" tone="primary" /> : null}
            </Row>
          );
        })}
      </Card>

      {order.status === 'Cancelled' ? (
        <Card>
          <Txt variant="label">Order cancelled</Txt>
          <Txt variant="small" tone="muted">
            {tl('{reason}. If you paid online, we will contact you about your refund.', { reason: tl(order.cancelReason ?? '') })}
          </Txt>
        </Card>
      ) : null}

      {failed ? (
        <Card>
          <Txt variant="label">Delivery not completed</Txt>
          <Txt variant="small" tone="muted">
            {tl('{reason}. We will call you to arrange a new delivery.', { reason: tl(order.failReason ?? '') })}
          </Txt>
        </Card>
      ) : null}

      {order.status === 'Delivered' ? (
        <Card>
          <Txt variant="label">Delivered</Txt>
          <Txt variant="small" tone="muted">
            Thank you for shopping with us.
          </Txt>
          <DeliveryPhoto order={order} />
        </Card>
      ) : null}

      {missing.length > 0 ? (
        <Card>
          <Txt variant="label">Some items are not available</Txt>
          <Txt variant="small" tone="muted">
            {tl('{items}. We will contact you about these.', { items: missing.map((i) => i.name).join(', ') })}
          </Txt>
        </Card>
      ) : null}

      <Card style={styles.delivery}>
        <Txt variant="label">Delivering to</Txt>
        <Txt variant="small">{order.address}</Txt>
      </Card>

      {/* What was bought, what it costs, and whether it is paid. */}
      <Card style={styles.delivery}>
        <Row>
          <Txt variant="label">Payment</Txt>
          <Pill label={payment} tone={paymentTone[payment]} />
        </Row>
        {order.items.map((item) => (
          <Row key={item.id}>
            <Txt variant="small" tone={item.missing ? 'muted' : 'text'} style={styles.stepLabel}>
              {`${item.qty} × ${item.name}`}
            </Txt>
            <Txt variant="small" tone="muted">
              {item.missing ? 'Not charged' : rs(item.price * item.qty)}
            </Txt>
          </Row>
        ))}
        <OrderCosts subtotal={orderSubtotal(order)} discount={orderDiscount(order)} delivery={order.deliveryCharge} />
        <Row>
          <Txt variant="label">checkout.total</Txt>
          <Txt variant="label">{rs(orderTotal(order))}</Txt>
        </Row>
        {payment === 'Unpaid' || payment === 'Part paid' ? (
          <Txt variant="small">{tl('Pay {amount} in cash on delivery', { amount: rs(balanceDue(order)) })}</Txt>
        ) : null}
        {canPay && wallet ? (
          <>
            {error ? (
              <Txt variant="small" tone="danger" accessibilityRole="alert">
                {error}
              </Txt>
            ) : null}
            <Button label={tl('Pay with {wallet}', { wallet: methodLabel[wallet] })} loading={paying} onPress={() => void pay()} />
          </>
        ) : null}
        {payment === 'To check' ? (
          <Txt variant="small" tone="muted">
            We are checking that your payment arrived.
          </Txt>
        ) : null}
        {payment === 'Refund due' ? (
          <Txt variant="small">{tl('We owe you {amount}. We will call you about it.', { amount: rs(-balanceDue(order)) })}</Txt>
        ) : null}
        {order.billNo ? (
          <Txt variant="caption" tone="muted">
            {tl('Bill {no}', { no: billLabel(order.billNo) })}
          </Txt>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: { gap: 14 },
  stepLeft: { width: 16, alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: 7 },
  line: { width: 2, height: 22, marginTop: 2 },
  stepLabel: { flex: 1 },
  delivery: { gap: 4 },
});
