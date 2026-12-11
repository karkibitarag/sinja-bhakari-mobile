import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { products } from '@/data/mock';
import { useTheme } from '@/hooks/use-theme';

export default function StaffStockScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['bottom']} style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.list}>
        {products.map((product) => {
          const low = product.stock > 0 && product.stock <= 12;
          const out = product.stock === 0;
          return (
            <View
              key={product.id}
              style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <Image source={product.image} style={styles.thumb} resizeMode="cover" />
              <View style={styles.text}>
                <Text style={[styles.name, { color: theme.text }]}>{product.name}</Text>
                <Text style={[styles.unit, { color: theme.textSecondary }]}>{product.unit}</Text>
              </View>
              <View style={styles.count}>
                <Text style={[styles.stock, { color: out ? theme.danger : low ? theme.accent : theme.text }]}>
                  {product.stock}
                </Text>
                <Text style={[styles.unit, { color: theme.textSecondary }]}>
                  {out ? 'Out' : low ? 'Low' : 'In stock'}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: 16, gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: 10, gap: 12 },
  thumb: { width: 52, height: 52, borderRadius: 10 },
  text: { flex: 1, minWidth: 0 },
  name: { fontSize: 15, fontWeight: '600' },
  unit: { fontSize: 13, marginTop: 2 },
  count: { alignItems: 'flex-end' },
  stock: { fontSize: 20, fontWeight: '700' },
});
