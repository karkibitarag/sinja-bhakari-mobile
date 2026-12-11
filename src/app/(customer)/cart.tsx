import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CURRENCY } from '@/constants/store';
import { findProduct } from '@/data/mock';
import { useTheme } from '@/hooks/use-theme';
import { useCart } from '@/lib/cart';

export default function CartScreen() {
  const theme = useTheme();
  const { lines, setQty } = useCart();

  const rows = lines
    .map((line) => ({ line, product: findProduct(line.productId) }))
    .filter((row) => row.product !== undefined);

  const total = rows.reduce((sum, row) => sum + (row.product?.price ?? 0) * row.line.qty, 0);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>Your cart</Text>

      {rows.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Your cart is empty</Text>
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Add groceries from the Home tab.</Text>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.list}>
            {rows.map(({ line, product }) =>
              product ? (
                <View
                  key={line.productId}
                  style={[styles.row, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                  <Image source={product.image} style={styles.thumb} resizeMode="cover" />
                  <View style={styles.rowText}>
                    <Text style={[styles.name, { color: theme.text }]}>{product.name}</Text>
                    <Text style={[styles.unit, { color: theme.textSecondary }]}>
                      {CURRENCY} {product.price.toLocaleString('en-US')} · {product.unit}
                    </Text>
                  </View>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => setQty(line.productId, line.qty - 1)}
                      style={[styles.stepBtn, { borderColor: theme.border }]}>
                      <Text style={[styles.stepText, { color: theme.text }]}>−</Text>
                    </Pressable>
                    <Text style={[styles.qty, { color: theme.text }]}>{line.qty}</Text>
                    <Pressable
                      onPress={() => setQty(line.productId, line.qty + 1)}
                      style={[styles.stepBtn, { borderColor: theme.border }]}>
                      <Text style={[styles.stepText, { color: theme.text }]}>+</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null,
            )}
          </ScrollView>

          <View style={[styles.summary, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: theme.text }]}>Total</Text>
              <Text style={[styles.totalValue, { color: theme.primary }]}>
                {CURRENCY} {total.toLocaleString('en-US')}
              </Text>
            </View>
            <Text style={[styles.payment, { color: theme.textSecondary }]}>Payment: cash on delivery</Text>
            <Pressable style={[styles.checkout, { backgroundColor: theme.primary }]}>
              <Text style={[styles.checkoutText, { color: theme.onPrimary }]}>Place order</Text>
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  list: { gap: 10, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: 10, gap: 10 },
  thumb: { width: 56, height: 56, borderRadius: 10 },
  rowText: { flex: 1, minWidth: 0 },
  name: { fontSize: 15, fontWeight: '600' },
  unit: { fontSize: 13, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: { width: 30, height: 30, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 18, fontWeight: '600' },
  qty: { minWidth: 20, textAlign: 'center', fontSize: 15, fontWeight: '600' },
  summary: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 16, fontWeight: '600' },
  totalValue: { fontSize: 18, fontWeight: '700' },
  payment: { fontSize: 13 },
  checkout: { borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  checkoutText: { fontSize: 16, fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyText: { fontSize: 14 },
});
