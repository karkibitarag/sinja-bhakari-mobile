import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Chip, Pill, ProductImage, Txt, useTokens } from '@/components/ui/kit';
import { categories, products, type Product } from '@/data/mock';
import { rs } from '@/lib/format';
import { useCart } from '@/lib/cart';

// Search and browse. With no query it lists everything in the chosen category.
export default function CategoriesScreen() {
  const router = useRouter();
  const t = useTokens();
  const { add } = useCart();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const results = products.filter(
    (p) =>
      (category === null || p.category === category) &&
      (q === '' || p.name.toLowerCase().includes(q)),
  );

  const open = (product: Product) => router.push({ pathname: '/product/[id]', params: { id: product.id } });

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">Search</Txt>

      <View style={[styles.search, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search groceries · खोज्नुहोस्"
          placeholderTextColor={t.textSecondary}
          autoCapitalize="none"
          style={[styles.searchInput, { color: t.text }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="All" selected={category === null} onPress={() => setCategory(null)} />
        {categories.map((name) => (
          <Chip key={name} label={name} selected={category === name} onPress={() => setCategory(name)} />
        ))}
      </ScrollView>

      <Txt variant="small" tone="muted">
        {q ? `${results.length} results for "${query.trim()}"` : `${results.length} products`}
      </Txt>

      {results.length === 0 ? (
        <Txt variant="small" tone="muted">
          Nothing matches that search. Try another word.
        </Txt>
      ) : null}

      {results.map((product) => {
        const unavailable = product.stock <= 0 || product.licensePending;
        return (
          <Pressable
            key={product.id}
            accessibilityRole="button"
            onPress={() => open(product)}
            style={[styles.row, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
            <View style={styles.thumb}>
              <ProductImage source={product.image} height={56} radius={10} />
            </View>
            <View style={styles.info}>
              <Txt variant="label">{product.name}</Txt>
              <Txt variant="caption" tone="muted">
                {product.unit} · {rs(product.price)}
              </Txt>
              {product.licensePending ? <Pill label="Licence pending" tone="warning" /> : null}
              {product.stock <= 0 && !product.licensePending ? <Pill label="Out of stock" tone="danger" /> : null}
            </View>
            {unavailable ? null : (
              <Button label="+" style={styles.add} onPress={() => add(product.id)} />
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 14 },
  search: { height: 48, borderRadius: 24, borderWidth: 1, paddingHorizontal: 16, justifyContent: 'center' },
  searchInput: { fontSize: 16, padding: 0 },
  chips: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 10 },
  thumb: { width: 56 },
  info: { flex: 1, gap: 4, alignItems: 'flex-start' },
  add: { minHeight: 36, width: 36, height: 36, borderRadius: 18, paddingHorizontal: 0 },
});
