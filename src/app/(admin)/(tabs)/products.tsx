import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppBar, Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { products } from '@/data/mock';
import { rs } from '@/lib/format';
import { useOperations } from '@/lib/operations';

// Every product with its price and whether it is on sale. Tap a product to change it.
export default function AdminProductsScreen() {
  const router = useRouter();
  const t = useTokens();
  const { prices, available } = useOperations();

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <AppBar title="Products" showBack={false} />
      <ScrollView contentContainerStyle={styles.content}>
        {products.map((p) => {
          const on = available[p.id] ?? true;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.id } })}>
              <Card>
                <Row>
                  <View style={styles.grow}>
                    <Txt variant="label">{p.name}</Txt>
                    <Txt variant="caption" tone="muted">
                      {rs(prices[p.id] ?? p.price)} per {p.unit}
                    </Txt>
                  </View>
                  <Pill label={on ? 'On sale' : 'Hidden'} tone={on ? 'primary' : 'neutral'} />
                </Row>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  grow: { flex: 1 },
});
