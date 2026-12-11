import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ProductCard } from '@/components/product-card';
import { Chip, Skeleton, useTokens } from '@/components/ui/kit';
import { STORE_NAME, STORE_NAME_NE } from '@/constants/store';
import { Font } from '@/constants/theme';
import { departmentNames, departmentOf, products } from '@/data/mock';
import { useCart } from '@/lib/cart';
import { useLanguage } from '@/lib/language';

// Sizes follow the Figma frame "Home / Mobile" (390 px wide).
export default function HomeScreen() {
  const { t: tl } = useLanguage();
  const router = useRouter();
  const t = useTokens();
  const { add, qtyOf } = useCart();
  const { t: tr } = useLanguage();
  const [department, setDepartment] = useState(departmentNames[0]);
  const [loading, setLoading] = useState(true);

  // Sample data loads instantly; the skeleton shows the loading state from the design.
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const visible = products.filter((p) => departmentOf(p.category) === department);

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <View style={[styles.header, { backgroundColor: t.primary }]}>
        <Text style={styles.brand}>{STORE_NAME}</Text>
        <Text style={styles.brandNe}>{STORE_NAME_NE}</Text>
      </View>

      <View style={styles.body}>
        <Pressable
          accessibilityRole="search"
          onPress={() => router.push('/categories')}
          style={[styles.search, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
          <TextInput
            editable={false}
            placeholder={tl("Search groceries")}
            placeholderTextColor={t.textSecondary}
            style={[styles.searchInput, { color: t.text }]}
          />
        </Pressable>

        <Text style={[styles.heading, { color: t.text }]}>{tr('home.departments')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipRow}
          contentContainerStyle={styles.chips}>
          {departmentNames.map((name) => (
            <Chip key={name} label={name} selected={name === department} onPress={() => setDepartment(name)} />
          ))}
        </ScrollView>

        <Text style={[styles.heading, { color: t.text }]}>{tr('home.popular')}</Text>

        <View style={styles.grid}>
          {loading
            ? [0, 1, 2, 3].map((i) => <Skeleton key={i} height={232} width={163} radius={16} />)
            : visible.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  inCart={qtyOf(product.id)}
                  onOpen={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
                  onAdd={() => add(product.id)}
                />
              ))}
        </View>

        {!loading && visible.length === 0 ? (
          <Text style={[styles.empty, { color: t.textSecondary }]}>
            Products for {department} are coming soon.
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  header: { height: 124, paddingHorizontal: 24, paddingTop: 56, gap: 2 },
  brand: { fontFamily: Font.semi, fontSize: 22, color: '#FFFFFF' },
  brandNe: { fontFamily: 'NotoSansDevanagari_400Regular', fontSize: 14, color: '#FFFFFF' },
  body: { paddingHorizontal: 24, paddingTop: 12 },
  search: {
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    paddingLeft: 18,
    paddingRight: 18,
    justifyContent: 'center',
  },
  searchInput: { fontFamily: Font.regular, fontSize: 15, padding: 0 },
  heading: { fontFamily: Font.semi, fontSize: 18, lineHeight: 22, marginTop: 20 },
  chipRow: { marginTop: 6, marginHorizontal: -24, height: 36 },
  chips: { paddingHorizontal: 24, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16, marginTop: 10 },
  empty: { fontFamily: Font.regular, fontSize: 14, lineHeight: 20, marginTop: 16 },
});
