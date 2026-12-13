import { searchTerms } from '@/lib/search';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { iconOf } from '@/components/department-icons';
import { Icon } from '@/components/ui/icon';
import { AppBar, Chip, ProductImage, SearchField, Txt, useTokens } from '@/components/ui/kit';
import { categoriesOf, departmentNames, departmentOf, type Product } from '@/data/mock';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';

// Sizes follow the Figma frame "Search results / Mobile" (38:38), 390 px wide.
// Search and browse. Pick a department, then optionally one of its categories.
export default function CategoriesScreen() {
  const { t: tl } = useLanguage();
  const router = useRouter();
  const t = useTokens();
  const { add } = useCart();
  const { products, priceOf, isOnSale, stock } = useOperations();
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const terms = searchTerms(q);
  const results = products.filter(
    (p) =>
      (department === null || departmentOf(p.category) === department) &&
      (category === null || p.category === category) &&
      (q === '' ||
        terms.some((term) => p.name.toLowerCase().includes(term)) ||
        terms.some((term) => p.category.toLowerCase().includes(term)) ||
        terms.some((term) => (departmentOf(p.category) ?? '').toLowerCase().includes(term))),
  );

  const open = (product: Product) => router.push({ pathname: '/product/[id]', params: { id: product.id } });

  return (
    <View style={[styles.screen, { backgroundColor: t.background }]}>
      <AppBar title="Search" showBack={false} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SearchField value={query} onChangeText={setQuery} placeholder="Search groceries" />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
          <Chip
            compact
            label="All"
            selected={department === null}
            onPress={() => {
              setDepartment(null);
              setCategory(null);
            }}
          />
          {departmentNames.map((name) => (
            <Chip
              key={name}
              compact
              label={name}
              selected={department === name}
              onPress={() => {
                setDepartment(name);
                setCategory(null);
              }}
            />
          ))}
        </ScrollView>

        {department ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
            <Chip compact label="All in department" selected={category === null} onPress={() => setCategory(null)} />
            {categoriesOf(department).map((name) => (
              <Chip key={name} compact label={name} selected={category === name} onPress={() => setCategory(name)} />
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.results}>
          <Txt variant="small" tone="muted">
            {q
              ? tl('{count} results for "{query}"', { count: results.length, query: query.trim() })
              : tl('{count} products', { count: results.length })}
          </Txt>

          {results.length === 0 ? (
            <Txt variant="small" tone="muted">
              Nothing matches that search. Try another word.
            </Txt>
          ) : null}

          <View style={styles.list}>
            {results.map((product) => {
              const status = product.licensePending
                ? 'Licence pending'
                : (stock[product.id] ?? 0) <= 0
                  ? 'Out of stock'
                  : isOnSale(product.id)
                    ? null
                    : 'Not available right now';
              return (
                // Opening and adding are separate buttons, so no button sits inside another.
                <View key={product.id} style={[styles.card, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={product.name}
                    onPress={() => open(product)}
                    style={({ pressed }) => [styles.open, { opacity: pressed ? 0.6 : 1 }]}>
                    <View style={styles.thumb}>
                      <ProductImage source={product.image} icon={iconOf(product.category)} height={56} radius={14} />
                    </View>
                    <View style={styles.info}>
                      <Txt variant="label" numberOfLines={1}>
                        {product.name}
                      </Txt>
                      <Txt variant="small" tone="muted" numberOfLines={1}>
                        {`${rs(priceOf(product.id))} / ${product.unit}`}
                      </Txt>
                      {status ? (
                        <Txt variant="caption" tone="danger">
                          {status}
                        </Txt>
                      ) : null}
                    </View>
                  </Pressable>

                  {status ? null : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Add ${product.name}`}
                      hitSlop={4}
                      onPress={() => add(product.id)}
                      style={({ pressed }) => [styles.add, { backgroundColor: t.primary, opacity: pressed ? 0.85 : 1 }]}>
                      <Icon name="add" size={22} color={t.onPrimary} />
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32, gap: 16 },
  chipRow: { marginHorizontal: -16 },
  chips: { paddingHorizontal: 16, gap: 10 },
  results: { gap: 6 },
  list: { gap: 12, marginTop: 6 },
  card: { minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 11, borderRadius: 20, borderWidth: 1 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 56 },
  info: { flex: 1, gap: 2 },
  add: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
