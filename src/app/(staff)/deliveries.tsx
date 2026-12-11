import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CURRENCY } from '@/constants/store';
import { orders } from '@/data/mock';
import { useTheme } from '@/hooks/use-theme';

// Shown only to staff with delivery permission. Sample rule for now:
// every staff member sees this tab until the permission is added to the database.
export default function StaffDeliveriesScreen() {
  const theme = useTheme();
  const today = orders.filter((o) => o.status === 'Out for delivery' || o.status === 'Packed');

  return (
    <SafeAreaView edges={['bottom']} style={[styles.container, { backgroundColor: theme.background }]}>
      {today.length === 0 ? (
        <Text style={[styles.empty, { color: theme.textSecondary }]}>No deliveries waiting.</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {today.map((order) => (
            <View
              key={order.no}
              style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <View style={styles.row}>
                <Text style={[styles.orderNo, { color: theme.text }]}>{order.no}</Text>
                <Text style={[styles.status, { color: theme.accent }]}>{order.status}</Text>
              </View>
              <Text style={[styles.customer, { color: theme.text }]}>{order.customer}</Text>
              <Text style={[styles.meta, { color: theme.textSecondary }]}>{order.address}</Text>
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                Collect {CURRENCY} {order.total.toLocaleString('en-US')} in cash
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: 16, gap: 12 },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 15 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNo: { fontSize: 15, fontWeight: '700' },
  status: { fontSize: 13, fontWeight: '700' },
  customer: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, lineHeight: 18 },
});
