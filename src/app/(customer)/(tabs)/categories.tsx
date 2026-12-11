import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, Chip, ProductImage, Txt, useTokens } from '@/components/ui/kit';
import { Font } from '@/constants/theme';
import { categoriesOf, departmentNames, departmentOf, products, type Product } from '@/data/mock';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';

// Sizes follow the Figma frame "Search results / Mobile" (38:38), 390 px wide.
// Search and browse. Pick a department, then optionally one of its categories.
export default function CategoriesScreen() {
  const { t: tl } = useLanguage();
  const router = useRouter();
  const t = useTokens();
  const { add } = useCart();
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const results = products.filter(
    (p) =>
      (department === null || departmentOf(p.category) === department) &&
      (category === null || p.category === category) &&
      (q === '' ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (departmentOf(p.category) ?? '').toLowerCase().includes(q)),
  );

  const open = (product: Product) => router.push({ pathname: '/product/[id]', params: { id: product.id } });

  return (
    <View style={[styles.screen, { backgroundColor: t.background }]}>
      <AppBar title="Search" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.search, { backgroundColor: t.background, borderColor: t.border }]}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tl("Search groceries")}
            placeholderTextColor={t.textSecondary}
            autoCapitalize="none"
            style={[styles.searchInput, { color: t.text }]}
          />
        </View>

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
            {q ? `${results.length} results for "${query.trim()}"` : `${results.length} products`}
          </Txt>

          {results.length === 0 ? (
            <Txt variant="small" tone="muted">
              Nothing matches that search. Try another word.
            </Txt>
          ) : null}

          <View style={styles.list}>
            {results.map((product) => {
              const unavailable = product.stock <= 0 || product.licensePending;
              return (
                <View key={product.id} style={[styles.card, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => open(product)}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.thumb} pointerEvents="none">
                    <ProductImage source={product.image} height={56} radius={10} />
                  </View>
                  <Txt variant="label" numberOfLines={1} style={styles.name} pointerEvents="none">
                    {product.name}
                  </Txt>
                  <Txt variant="small" tone="muted" style={styles.unit} pointerEvents="none">
                    {product.unit}
                  </Txt>
                  <Txt variant="label" style={styles.price} pointerEvents="none">
                    {rs(product.price)}
                  </Txt>

                  {product.licensePending ? (
                    <Txt variant="caption" tone="muted" style={styles.status} pointerEvents="none">
                      Licence pending
                    </Txt>
                  ) : null}
                  {product.stock <= 0 && !product.licensePending ? (
                    <Txt variant="caption" tone="muted" style={styles.status} pointerEvents="none">
                      Out of stock
                    </Txt>
                  ) : null}

                  {unavailable ? null : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Add ${product.name}`}
                      onPress={() => add(product.id)}
                      style={[styles.add, { backgroundColor: t.primary }]}>
                      <Text style={[styles.addLabel, { color: t.onPrimary }]}>+</Text>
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
  // Search field top 76 (app bar 64 + 12), chips top 140, results top 188.
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32, gap: 16 },
  search: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 15,
    justifyContent: 'center',
  },
  searchInput: { fontFamily: Font.regular, fontSize: 16, lineHeight: 24, padding: 0 },
  chipRow: { marginHorizontal: -16 },
  chips: { paddingHorizontal: 16, gap: 10 },
  results: { gap: 6 },
  list: { gap: 16, marginTop: 10 },
  // Result card: 358 x 80, radius 12, image at (11, 11), text column at x 79.
  card: { height: 80, borderRadius: 12, borderWidth: 1 },
  thumb: { position: 'absolute', left: 11, top: 11, width: 56 },
  name: { position: 'absolute', left: 79, top: 11, width: 200 },
  unit: { position: 'absolute', left: 79, top: 31, width: 200 },
  price: { position: 'absolute', left: 79, top: 53 },
  status: { position: 'absolute', right: 19, top: 55 },
  add: {
    position: 'absolute',
    left: 289,
    top: 19,
    width: 52,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addLabel: { fontFamily: Font.semi, fontSize: 20, lineHeight: 28 },
});
