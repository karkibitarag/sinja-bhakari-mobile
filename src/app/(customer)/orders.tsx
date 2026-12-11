import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CURRENCY } from '@/constants/store';
import { orders, type OrderStatus } from '@/data/mock';
import { useTheme } from '@/hooks/use-theme';

const statusColor = (status: OrderStatus, theme: ReturnType<typeof useTheme>) => {
  switch (status) {
    case 'Delivered':
      return theme.success;
    case 'Out for delivery':
      return theme.accent;
    default:
      return theme.primary;
  }
};

export default function OrdersScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>My orders</Text>
      <ScrollView contentContainerStyle={styles.list}>
        {orders.map((order) => (
          <View
            key={order.no}
            style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <View style={styles.row}>
              <Text style={[styles.orderNo, { color: theme.text }]}>{order.no}</Text>
              <Text style={[styles.status, { color: statusColor(order.status, theme) }]}>{order.status}</Text>
            </View>
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              {order.date} · {order.items} items
            </Text>
            <Text style={[styles.total, { color: theme.text }]}>
              {CURRENCY} {order.total.toLocaleString('en-US')}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  list: { gap: 10, paddingBottom: 16 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNo: { fontSize: 15, fontWeight: '700' },
  status: { fontSize: 13, fontWeight: '700' },
  meta: { fontSize: 13 },
  total: { fontSize: 15, fontWeight: '600' },
});
