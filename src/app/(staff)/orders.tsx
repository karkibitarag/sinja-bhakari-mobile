import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CURRENCY } from '@/constants/store';
import { orders as sampleOrders, type Order, type OrderStatus } from '@/data/mock';
import { useTheme } from '@/hooks/use-theme';

// The next step for each status, shown as the action button.
const nextAction: Partial<Record<OrderStatus, { label: string; next: OrderStatus }>> = {
  New: { label: 'Start packing', next: 'Packed' },
  Packed: { label: 'Send out for delivery', next: 'Out for delivery' },
  'Out for delivery': { label: 'Mark delivered', next: 'Delivered' },
};

export default function StaffOrdersScreen() {
  const theme = useTheme();
  const [orders, setOrders] = useState<Order[]>(sampleOrders);

  const advance = (no: string, next: OrderStatus) =>
    setOrders((current) => current.map((o) => (o.no === no ? { ...o, status: next } : o)));

  return (
    <SafeAreaView edges={['bottom']} style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.list}>
        {orders.map((order) => {
          const action = nextAction[order.status];
          return (
            <View
              key={order.no}
              style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <View style={styles.row}>
                <Text style={[styles.orderNo, { color: theme.text }]}>{order.no}</Text>
                <Text style={[styles.status, { color: theme.primary }]}>{order.status}</Text>
              </View>
              <Text style={[styles.customer, { color: theme.text }]}>{order.customer}</Text>
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                {order.address} · {order.items} items · {CURRENCY} {order.total.toLocaleString('en-US')}
              </Text>
              {action && (
                <Pressable
                  onPress={() => advance(order.no, action.next)}
                  style={({ pressed }) => [styles.button, { backgroundColor: theme.primary }, pressed && styles.pressed]}>
                  <Text style={[styles.buttonText, { color: theme.onPrimary }]}>{action.label}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: 16, gap: 12 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNo: { fontSize: 15, fontWeight: '700' },
  status: { fontSize: 13, fontWeight: '700' },
  customer: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, lineHeight: 18 },
  button: { borderRadius: 8, paddingVertical: 11, alignItems: 'center', marginTop: 6 },
  buttonText: { fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.8 },
});
