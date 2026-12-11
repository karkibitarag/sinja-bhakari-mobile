import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CURRENCY, STORE_NAME } from '@/constants/store';
import { useTheme } from '@/hooks/use-theme';
import { useCart } from '@/lib/cart';
import { categories, products } from '@/data/mock';

export default function HomeScreen() {
  const theme = useTheme();
  const { add, count } = useCart();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const visible = products.filter((p) => {
    const matchesCategory = category === 'All' || p.category === category;
    const matchesQuery = p.name.toLowerCase().includes(query.trim().toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.storeName, { color: theme.primary }]}>{STORE_NAME}</Text>
            <Text style={[styles.location, { color: theme.textSecondary }]}>Delivering to your location</Text>
          </View>
          <View style={[styles.cartBadge, { backgroundColor: theme.backgroundSelected }]}>
            <Text style={[styles.cartBadgeText, { color: theme.text }]}>Cart {count}</Text>
          </View>
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search groceries"
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.search,
            { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {categories.map((name) => {
            const selected = name === category;
            return (
              <Pressable
                key={name}
                onPress={() => setCategory(name)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? theme.primary : theme.backgroundElement,
                    borderColor: selected ? theme.primary : theme.border,
                  },
                ]}>
                <Text style={[styles.chipText, { color: selected ? theme.onPrimary : theme.text }]}>{name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.grid}>
          {visible.map((product) => {
            const inStock = product.stock > 0;
            return (
              <View
                key={product.id}
                style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                <Image source={product.image} style={styles.photo} resizeMode="cover" />
                <Text style={[styles.name, { color: theme.text }]}>{product.name}</Text>
                <Text style={[styles.unit, { color: theme.textSecondary }]}>{product.unit}</Text>
                <Text style={[styles.price, { color: theme.primary }]}>
                  {CURRENCY} {product.price.toLocaleString('en-US')}
                </Text>
                <Pressable
                  disabled={!inStock}
                  onPress={() => add(product.id)}
                  style={({ pressed }) => [
                    styles.addButton,
                    { backgroundColor: inStock ? theme.primary : theme.border },
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.addText, { color: inStock ? theme.onPrimary : theme.textSecondary }]}>
                    {inStock ? 'Add' : 'Out of stock'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        {visible.length === 0 && (
          <Text style={[styles.empty, { color: theme.textSecondary }]}>No products match your search.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  storeName: { fontSize: 20, fontWeight: '700' },
  location: { fontSize: 13, marginTop: 4 },
  cartBadge: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  cartBadgeText: { fontSize: 14, fontWeight: '600' },
  search: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  chips: { gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 14, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  card: { width: '48%', borderRadius: 14, borderWidth: 1, padding: 10, gap: 4 },
  photo: { width: '100%', height: 110, borderRadius: 10, marginBottom: 6 },
  name: { fontSize: 15, fontWeight: '600' },
  unit: { fontSize: 13 },
  price: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  addButton: { borderRadius: 8, paddingVertical: 9, alignItems: 'center', marginTop: 8 },
  addText: { fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.8 },
  empty: { textAlign: 'center', marginTop: 24, fontSize: 15 },
});
