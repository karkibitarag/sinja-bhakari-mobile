import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { iconOf } from '@/components/department-icons';
import { AppBar, Button, Card, Pill, ProductImage, Row, SearchField, Txt, useTokens } from '@/components/ui/kit';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { searchTerms } from '@/lib/search';

// Every product with its photo, price, stock and whether customers can see it.
// Add a new one at the top, or tap one to change it.
export default function AdminProductsScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { products, priceOf, available, stock } = useOperations();
  const [query, setQuery] = useState('');
  const terms = searchTerms(query);
  const shown = products.filter((p) => terms.length === 0 || terms.some((term) => p.name.toLowerCase().includes(term)));

  return (
    <View style={[styles.grow, { backgroundColor: t.background }]}>
      <AppBar title="Products" showBack={false} />
      <FlatList
        data={shown}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.head}>
            <Button label="Add new product" icon="add" onPress={() => router.push('/new-product')} />
            <SearchField value={query} onChangeText={setQuery} placeholder="Search products" />
          </View>
        }
        ListEmptyComponent={
          <Txt variant="small" tone="muted">
            No products match.
          </Txt>
        }
        renderItem={({ item: p }) => {
          const on = available[p.id] ?? true;
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.id } })}>
              <Card>
                <Row>
                  <View style={styles.thumb}>
                    <ProductImage source={p.image} icon={iconOf(p.category)} height={48} radius={10} />
                  </View>
                  <View style={styles.grow}>
                    <Txt variant="label">{p.name}</Txt>
                    <Txt variant="caption" tone="muted">
                      {`${rs(priceOf(p.id))} / ${p.unit} · ${tl('{count} left', { count: stock[p.id] ?? 0 })}`}
                    </Txt>
                  </View>
                  <Pill label={on ? 'On sale' : 'Hidden'} tone={on ? 'primary' : 'neutral'} />
                </Row>
              </Card>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  head: { gap: 12, paddingBottom: 4 },
  grow: { flex: 1 },
  thumb: { width: 48 },
});
