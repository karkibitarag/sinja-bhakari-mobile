import { GuestGate } from '@/components/guest-gate';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { orderTotal, paymentState } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations, type OrderStatus } from '@/lib/operations';
import { useProfile } from '@/lib/profile';
import { isLive } from '@/lib/supabase';

const pillTone: Record<OrderStatus, 'primary' | 'neutral' | 'warning' | 'danger'> = {
  New: 'primary',
  Packed: 'warning',
  'Out for delivery': 'warning',
  Delivered: 'neutral',
  Failed: 'danger',
  Cancelled: 'neutral',
};

// The customer's orders. Status follows the staff side live, because both read the same order list.
function OrdersScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { profile } = useProfile();
  const { orders: all, loading } = useOperations();
  // Live, the server only sends this customer's orders. The demo has everyone's in memory, so pick by name.
  const orders = isLive ? all : all.filter((o) => o.channel === 'app' && o.customer === profile.name);

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">My orders</Txt>
      {orders.length === 0 ? (
        <Txt variant="small" tone="muted">
          {loading ? 'Loading…' : 'Your orders will show here.'}
        </Txt>
      ) : null}

      {orders.map((order) => (
        <Pressable
          key={order.no}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/order/[no]', params: { no: order.no } })}>
          <Card>
            <Row>
              <Txt variant="label">{order.no}</Txt>
              <Pill label={order.status} tone={pillTone[order.status]} />
            </Row>
            <Row>
              <Txt variant="small" tone="muted">
                {`${order.placedAt} · ${tl(paymentState(order))}`}
              </Txt>
              <Txt variant="label">{rs(orderTotal(order))}</Txt>
            </Row>
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
});

export default function GatedOrdersScreen() {
  return (
    <GuestGate title="My orders" message="Sign in to see the orders you have placed.">
      <OrdersScreen />
    </GuestGate>
  );
}
