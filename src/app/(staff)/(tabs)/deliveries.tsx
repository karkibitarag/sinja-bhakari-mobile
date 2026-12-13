import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { groupDigits, rs } from '@/lib/format';
import { orderTotal, useOperations } from '@/lib/operations';

// Today's rider list: orders packed and ready, or already out for delivery.
export default function DeliveriesScreen() {
  const router = useRouter();
  const t = useTokens();
  const { orders } = useOperations();

  const riding = orders.filter((o) => o.status === 'Packed' || o.status === 'Out for delivery');
  const toCollect = riding.filter((o) => !o.paidOnline).reduce((sum, o) => sum + orderTotal(o), 0);

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">Deliveries</Txt>
      <Txt variant="small" tone="muted">
        {riding.length} orders · Rs. {groupDigits(toCollect)} to collect
      </Txt>

      {riding.length === 0 ? (
        <Txt variant="small" tone="muted">
          No deliveries right now.
        </Txt>
      ) : null}

      {riding.map((order) => (
        <Pressable
          key={order.no}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/delivery/[no]', params: { no: order.no } })}>
          <Card style={styles.card}>
            <Row>
              <Txt variant="label">{order.no}</Txt>
              <Pill label={order.status} tone={order.status === 'Out for delivery' ? 'primary' : 'neutral'} />
            </Row>
            <Txt variant="small">{order.address}</Txt>
            <Row>
              <Txt variant="small" tone="muted">
                {order.paidOnline ? `Paid online ${rs(orderTotal(order))}` : `Cash to collect ${rs(orderTotal(order))}`}
              </Txt>
              <Txt variant="caption" tone="muted">
                Ordered {order.placedAt}
              </Txt>
            </Row>
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
  card: { gap: 6 },
});
