import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { cashToCollect, orderTotal, paymentState } from '@/lib/billing';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';

// Today's rider list: orders packed and ready, or already out for delivery.
export default function DeliveriesScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { orders } = useOperations();

  const riding = orders.filter((o) => o.status === 'Packed' || o.status === 'Out for delivery');
  const toCollect = riding.reduce((sum, o) => sum + cashToCollect(o), 0);

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">Deliveries</Txt>
      <Txt variant="small" tone="muted">
        {tl('{count} orders · {amount} to collect', { count: riding.length, amount: rs(toCollect) })}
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
                {cashToCollect(order) > 0
                  ? tl('Cash to collect {amount}', { amount: rs(cashToCollect(order)) })
                  : `${tl(paymentState(order))} · ${rs(orderTotal(order))}`}
              </Txt>
              <Txt variant="caption" tone="muted">
                {tl('Ordered {time}', { time: order.placedAt })}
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
