// Product tile used in the home grid.
import { Pressable, StyleSheet, View } from 'react-native';

import type { Product } from '@/data/mock';
import { rs } from '@/lib/format';

import { Button, ProductImage, Txt, Pill, useTokens } from '@/components/ui/kit';

export function ProductCard({
  product,
  inCart,
  onOpen,
  onAdd,
}: {
  product: Product;
  inCart: number;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const t = useTokens();
  const soldOut = product.stock <= 0;
  const unavailable = soldOut || product.licensePending;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={product.name}
      onPress={onOpen}
      style={[styles.card, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
      <ProductImage source={product.image} />
      <Txt variant="label" numberOfLines={1}>
        {product.name}
      </Txt>
      <Txt variant="caption" tone="muted">
        {rs(product.price)} / {product.unit}
      </Txt>
      <View style={styles.footer}>
        {product.licensePending ? (
          <Pill label="Licence pending" tone="warning" />
        ) : soldOut ? (
          <Pill label="Out of stock" tone="danger" />
        ) : inCart > 0 ? (
          <Txt variant="caption" tone="primary">
            {inCart} in cart
          </Txt>
        ) : (
          <View />
        )}
        {unavailable ? null : (
          <Button
            label="+"
            variant="primary"
            style={styles.addButton}
            onPress={onAdd}
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 10, gap: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  addButton: { minHeight: 32, width: 32, height: 32, borderRadius: 16, paddingHorizontal: 0 },
});
