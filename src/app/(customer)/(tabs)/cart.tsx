import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { iconOf } from '@/components/department-icons';
import {
  AmountButton,
  AppBar,
  Button,
  Card,
  IconButton,
  ProductImage,
  Row,
  Screen,
  Sheet,
  Stepper,
  Txt,
  useTokens,
} from '@/components/ui/kit';
import { findProduct } from '@/data/mock';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';

export default function CartScreen() {
  const router = useRouter();
  const t = useTokens();
  const { lines, setQty, total, subtotal, discount, couponCode, count, hasUnavailable, isAvailable } = useCart();
  const { priceOf, stock } = useOperations();
  const { t: tl } = useLanguage();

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
      <AppBar title="Cart" showBack={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <Txt variant="label" style={styles.heading}>
          {tl('{count} items', { count })}
        </Txt>

        {lines.map((line) => {
          const product = findProduct(line.productId);
          if (!product) return null;
          const available = isAvailable(line.productId);
          return (
            <Card key={line.productId} style={styles.line}>
              <View style={styles.thumb}>
                <ProductImage source={product.image} icon={iconOf(product.category)} height={92} radius={14} />
              </View>
              <View style={styles.info}>
                <View style={styles.top}>
                  <View style={styles.grow}>
                    <Txt variant="label" numberOfLines={1}>
                      {product.name}
                    </Txt>
                    <Txt variant="caption" tone="muted">
                      {`${rs(priceOf(product.id))} / ${product.unit}`}
                    </Txt>
                  </View>
                  <IconButton icon="trash" label="Remove" size={32} onPress={() => setQty(line.productId, 0)} />
                </View>
                {available ? (
                  <Row>
                    <Txt variant="label" style={styles.price}>
                      {rs(priceOf(product.id) * line.qty)}
                    </Txt>
                    <Stepper
                      value={line.qty}
                      min={1}
                      max={stock[product.id] ?? 0}
                      onChange={(next) => setQty(line.productId, next)}
                    />
                  </Row>
                ) : (
                  <Txt variant="caption" tone="danger">
                    Not available right now. Remove it to check out.
                  </Txt>
                )}
              </View>
            </Card>
          );
        })}
      </ScrollView>

      <Sheet style={styles.summary}>
        <Txt variant="label" style={styles.heading}>
          Order summary
        </Txt>
        <Row>
          <Txt variant="small" tone="muted">
            Item total
          </Txt>
          <Txt variant="small">{rs(subtotal)}</Txt>
        </Row>
        {couponCode ? (
          <Row>
            <Txt variant="small" tone="muted">
              {tl('Coupon {code}', { code: couponCode })}
            </Txt>
            <Txt variant="small" tone="primary">
              {`− ${rs(discount)}`}
            </Txt>
          </Row>
        ) : null}
        <AmountButton amount={rs(total)} label="Checkout" disabled={hasUnavailable} onPress={() => router.push('/checkout')} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flex: 1 },
  content: { padding: 16, paddingTop: 4, paddingBottom: 24, gap: 12 },
  heading: { fontSize: 16 },
  empty: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  center: { textAlign: 'center' },
  line: { flexDirection: 'row', padding: 10, gap: 12 },
  thumb: { width: 92 },
  info: { flex: 1, justifyContent: 'space-between', gap: 6 },
  top: { flexDirection: 'row', gap: 8 },
  price: { fontSize: 16 },
  summary: { gap: 10, paddingBottom: 12 },
});
