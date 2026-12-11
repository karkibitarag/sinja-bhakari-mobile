import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ProductCard } from '@/components/product-card';
import { Chip, Skeleton, Txt, useTokens } from '@/components/ui/kit';
import { STORE_NAME, STORE_NAME_NE } from '@/constants/store';
import { categories, products } from '@/data/mock';
import { useCart } from '@/lib/cart';

export default function HomeScreen() {
  const router = useRouter();
  const t = useTokens();
  const { add, qtyOf } = useCart();
  const [category, setCategory] = useState(categories[0]);
  const [loading, setLoading] = useState(true);

  // Sample data loads instantly; the skeleton shows the loading state from the design.
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const visible = products.filter((p) => p.category === category);

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <View style={[styles.header, { backgroundColor: t.primary }]}>
        <Txt variant="h2" tone="onPrimary" style={styles.brand}>
          {STORE_NAME}
        </Txt>
        <Txt variant="small" tone="onPrimary" style={styles.brandNe}>
          {STORE_NAME_NE}
        </Txt>
        <Pressable
          accessibilityRole="search"
          onPress={() => router.push('/categories')}
          style={[styles.search, { backgroundColor: t.backgroundElement }]}>
          <TextInput
            editable={false}
            placeholder="Search groceries · खोज्नुहोस्"
            placeholderTextColor={t.textSecondary}
            style={[styles.searchInput, { color: t.text }]}
          />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Txt variant="h2">Categories</Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {categories.map((name) => (
            <Chip key={name} label={name} selected={name === category} onPress={() => setCategory(name)} />
          ))}
        </ScrollView>

        <Txt variant="h2">Popular now</Txt>

        {loading ? (
          <View style={styles.grid}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={styles.tile}>
                <Skeleton height={110} />
                <Skeleton height={14} width="80%" />
                <Skeleton height={12} width="50%" />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.grid}>
            {visible.map((product) => (
              <View key={product.id} style={styles.tile}>
                <ProductCard
                  product={product}
                  inCart={qtyOf(product.id)}
                  onOpen={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
                  onAdd={() => add(product.id)}
                />
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  header: { paddingHorizontal: 16, paddingTop: 56, paddingBottom: 16, gap: 2 },
  brand: { color: '#FFFFFF' },
  brandNe: { opacity: 0.85, marginBottom: 12 },
  search: { height: 48, borderRadius: 24, justifyContent: 'center', paddingHorizontal: 16 },
  searchInput: { fontSize: 16, padding: 0 },
  body: { padding: 16, gap: 16 },
  chips: { gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47%', gap: 6 },
});
