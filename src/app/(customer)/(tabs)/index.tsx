import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { departmentIcon } from '@/components/department-icons';
import { NoticeBell } from '@/components/notices';
import { ProductCard } from '@/components/product-card';
import { Icon } from '@/components/ui/icon';
import { Banner, Button, CategoryBubble, IconButton, SearchField, Skeleton, Txt, useTokens } from '@/components/ui/kit';
import { STORE_NAME, STORE_NAME_NE } from '@/constants/store';
import { departmentNames, departmentOf, type Product } from '@/data/mock';
import { useCart } from '@/lib/cart';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';
import { useProfile } from '@/lib/profile';
import { useSession } from '@/lib/session';

const PAGE = 12;

// Shop home: where we deliver, departments, then products in two staggered columns.
export default function HomeScreen() {
  const router = useRouter();
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const { add, qtyOf } = useCart();
  const { products, festival } = useOperations();
  const { t: tr } = useLanguage();
  const { role } = useSession();
  const { profile } = useProfile();
  const [department, setDepartment] = useState<string | null>(null); // null is every department
  const [shown, setShown] = useState(PAGE);
  const [loading, setLoading] = useState(true);

  // Sample data loads instantly; the skeleton shows the loading state from the design.
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const choose = (next: string | null) => {
    setDepartment(next);
    setShown(PAGE);
  };
  const matching = products.filter((p) => department === null || departmentOf(p.category) === department);
  const visible = matching.slice(0, shown);
  // The search box opens the right column, so the two columns sit half a card apart.
  const left = visible.filter((_, i) => i % 2 === 0);
  const right = visible.filter((_, i) => i % 2 === 1);

  const card = (product: Product) => (
    <ProductCard
      key={product.id}
      product={product}
      inCart={qtyOf(product.id)}
      onOpen={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
      onAdd={() => add(product.id)}
    />
  );
  const waiting = [0, 1].map((i) => <Skeleton key={i} height={196} radius={20} />);

  return (
    <ScrollView
      style={{ backgroundColor: t.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <IconButton icon="categories" label="tab.categories" onPress={() => router.navigate('/categories')} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={role === 'guest' ? STORE_NAME : tr('Delivery address')}
          onPress={() => router.navigate('/account')}
          style={styles.place}>
          <Txt variant="label" style={styles.store}>
            {STORE_NAME}
          </Txt>
          <View style={styles.placeRow}>
            {role === 'guest' ? null : <Icon name="pin" size={14} color={t.primaryText} />}
            <Txt variant="caption" tone="muted" numberOfLines={1}>
              {role === 'guest' ? STORE_NAME_NE : profile.area}
            </Txt>
          </View>
        </Pressable>
        {/* A guest has no orders to hear about. The Account tab is also in the bar below. */}
        {role === 'guest' ? (
          <IconButton icon="account" label="Account" onPress={() => router.navigate('/account')} />
        ) : (
          <NoticeBell />
        )}
      </View>

      {festival ? (
        <View style={styles.side}>
          <Banner title="Festival season">Order early to be sure of stock for family celebrations.</Banner>
        </View>
      ) : null}

      <Txt variant="label" style={[styles.side, styles.heading]}>
        tab.categories
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bubbles}>
        <CategoryBubble icon="all" label="All" selected={department === null} onPress={() => choose(null)} />
        {departmentNames.map((name) => (
          <CategoryBubble
            key={name}
            icon={departmentIcon(name)}
            label={name}
            selected={name === department}
            onPress={() => choose(name)}
          />
        ))}
      </ScrollView>

      <View style={[styles.side, styles.columns]}>
        <View style={styles.column}>{loading ? waiting : left.map(card)}</View>
        <View style={styles.column}>
          <SearchField placeholder="Search" onPress={() => router.navigate('/categories')} />
          {loading ? waiting : right.map(card)}
        </View>
      </View>

      {!loading && matching.length === 0 && department ? (
        <Txt variant="small" tone="muted" style={styles.side}>
          {tr('Products for {department} are coming soon.', { department: tr(department) })}
        </Txt>
      ) : null}
      {!loading && matching.length > shown ? (
        <View style={styles.side}>
          <Button label="Show more" variant="secondary" onPress={() => setShown((n) => n + PAGE)} />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24, gap: 16 },
  side: { marginHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16 },
  place: { flex: 1, alignItems: 'center' },
  store: { fontSize: 17, lineHeight: 22 },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heading: { fontSize: 16 },
  bubbles: { paddingHorizontal: 10, gap: 4 },
  columns: { flexDirection: 'row', gap: 12 },
  column: { flex: 1, gap: 12 },
});
