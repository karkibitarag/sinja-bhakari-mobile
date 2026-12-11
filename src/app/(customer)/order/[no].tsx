import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, Card, Pill, Row, Screen, Txt, useTokens } from '@/components/ui/kit';
import { findCustomerOrder, type OrderStatus } from '@/data/mock';
import { rs } from '@/lib/format';

const steps: OrderStatus[] = ['New', 'Packed', 'Out for delivery', 'Delivered'];
const stepLabels = ['Order placed', 'Packed', 'Out for delivery', 'Delivered'];

export default function OrderTrackingScreen() {
  const t = useTokens();
  const router = useRouter();
  const { no = '' } = useLocalSearchParams<{ no: string }>();
  const order = findCustomerOrder(no);
  const current = steps.indexOf(order.status);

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
              {index === current ? <Pill label="Now" tone="primary" /> : null}
            </Row>
          );
        })}
      </Card>

      <Card style={styles.delivery}>
        <Txt variant="label">Delivering to</Txt>
        <Txt variant="small">Kohalpur, Ward 10, Banke</Txt>
        <Txt variant="label">
          {order.paidOnline ? 'Paid online' : `Pay ${rs(order.total)} in cash on delivery`}
        </Txt>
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
