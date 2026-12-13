import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Card, Pill, Row, Txt, useTokens } from '@/components/ui/kit';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { LOW_STOCK, useOperations, type Product } from '@/lib/operations';

// One Stock screen with two sections: products to reorder first, then everything else in stock.
export default function StaffStockScreen() {
  const router = useRouter();
  const t = useTokens();
  const { t: tl } = useLanguage();
  const { products, stock, priceOf } = useOperations();

  const low = products.filter((p) => (stock[p.id] ?? 0) <= LOW_STOCK);
  const inStock = products.filter((p) => (stock[p.id] ?? 0) > LOW_STOCK);

  const row = (product: Product) => {
    const count = stock[product.id] ?? 0;
    return (
      <Row key={product.id}>
        <View style={styles.info}>
          <Txt variant="label">{product.name}</Txt>
          <Txt variant="caption" tone="muted">
            {`${tl('{count} left', { count })} · ${rs(priceOf(product.id))}`}
          </Txt>
        </View>
        {count <= LOW_STOCK ? <Pill label="Low" tone="warning" /> : null}
        <Button
          label="Adjust"
          variant="secondary"
          style={styles.adjust}
          onPress={() => router.push({ pathname: '/stock/[id]', params: { id: product.id } })}
        />
      </Row>
    );
  };

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.content}>
      <Txt variant="h1">Stock</Txt>

      <Card style={styles.section}>
        <Row>
          <Txt variant="label">Low stock</Txt>
          <Pill label={`${low.length}`} tone={low.length ? 'warning' : 'neutral'} />
        </Row>
        <Txt variant="caption" tone="muted">
          {tl('{count} or fewer left. Reorder these.', { count: LOW_STOCK })}
        </Txt>
        {low.length === 0 ? (
          <Txt variant="small" tone="muted">
            Nothing is low right now.
          </Txt>
        ) : (
          low.map(row)
        )}
      </Card>

      <Card style={styles.section}>
        <Row>
          <Txt variant="label">In stock</Txt>
          <Pill label={`${inStock.length}`} tone="neutral" />
        </Row>
        {inStock.length === 0 ? (
          <Txt variant="small" tone="muted">
            No products in stock.
          </Txt>
        ) : (
          inStock.map(row)
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 56, paddingBottom: 32, gap: 12 },
  section: { gap: 10 },
  info: { flex: 1, gap: 2 },
  adjust: { minHeight: 36, paddingHorizontal: 12 },
});
