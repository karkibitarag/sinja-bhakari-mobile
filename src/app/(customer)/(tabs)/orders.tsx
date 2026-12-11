import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { customerOrders, type OrderStatus } from '@/data/mock';
import { rs } from '@/lib/format';

const pillTone: Record<OrderStatus, 'primary' | 'neutral' | 'warning'> = {
  New: 'primary',
  Packed: 'warning',
  'Out for delivery': 'warning',
  Delivered: 'neutral',
};

export default function OrdersScreen() {
  const router = useRouter();
  const t = useTokens();

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">My orders</Txt>

      {customerOrders.map((order) => (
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
                {order.placedAt}
              </Txt>
              <Txt variant="label">{rs(order.total)}</Txt>
            </Row>
          </Card>
        </Pressable>
      ))}
      <View />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
});
