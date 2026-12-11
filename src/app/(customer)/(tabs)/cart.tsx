import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BottomBar, Button, Card, ProductImage, Row, Screen, Stepper, Txt, useTokens } from '@/components/ui/kit';
import { findProduct } from '@/data/mock';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';

export default function CartScreen() {
  const router = useRouter();
  const t = useTokens();
  const { lines, setQty, total, count } = useCart();

  if (lines.length === 0) {
    return (
      <Screen>
        <View style={styles.empty}>
          <Txt variant="h1" style={styles.center}>
            Your cart is empty
          </Txt>
          <Txt variant="small" tone="muted" style={styles.center}>
            Add fresh vegetables, groceries and household items to start.
          </Txt>
          <Button label="Start shopping" onPress={() => router.navigate('/')} />
        </View>
      </Screen>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: t.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Txt variant="h1">Your cart</Txt>

        {lines.map((line) => {
          const product = findProduct(line.productId);
          if (!product) return null;
          return (
            <Card key={line.productId} style={styles.line}>
              <Row>
                <View style={styles.thumb}>
                  <ProductImage source={product.image} height={64} radius={10} />
                </View>
                <View style={styles.info}>
                  <Txt variant="label">{product.name}</Txt>
                  <Txt variant="caption" tone="muted">
                    {rs(product.price)} / {product.unit}
                  </Txt>
                </View>
              </Row>
              <Row>
                <Stepper
                  value={line.qty}
                  min={0}
                  max={product.stock}
                  onChange={(next) => setQty(line.productId, next)}
                />
                <Txt variant="label">{rs(product.price * line.qty)}</Txt>
              </Row>
            </Card>
          );
        })}

        <Txt variant="small" tone="muted">
          Cash on delivery. Pay when your order arrives.
        </Txt>
      </ScrollView>

      <BottomBar>
        <Row>
          <View>
            <Txt variant="caption" tone="muted">
              Total · {count} items
            </Txt>
            <Txt variant="h2" tone="primary">
              {rs(total)}
            </Txt>
          </View>
          <Button label="Checkout" style={styles.checkout} onPress={() => router.push('/checkout')} />
        </Row>
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, paddingTop: 56, paddingBottom: 24, gap: 12 },
  empty: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  center: { textAlign: 'center' },
  line: { gap: 12 },
  thumb: { width: 64 },
  info: { flex: 1, gap: 4 },
  checkout: { minWidth: 160 },
});
