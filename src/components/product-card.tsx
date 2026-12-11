// Product tile used in the home grid. Sizes follow the Figma card: 163 x 232, photo 110 high.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Product } from '@/data/mock';
import { rs } from '@/lib/format';

import { Font } from '@/constants/theme';
import { Pill, ProductImage, useTokens } from '@/components/ui/kit';

export function ProductCard({
  product,
  onOpen,
  onAdd,
}: {
  product: Product;
  inCart: number;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const t = useTokens();
  const unavailable = product.stock <= 0 || !!product.licensePending;

  // The card is a plain view. Opening the product and adding to cart are separate buttons,
  // so no button sits inside another button.
  return (
    <View style={[styles.card, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={product.name}
        onPress={onOpen}
        style={styles.openArea}>
        <View style={styles.photo}>
          <ProductImage source={product.image} height={110} radius={0} />
        </View>
        <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={[styles.price, { color: t.textSecondary }]} numberOfLines={1}>
          {rs(product.price)} / {product.unit}
        </Text>
      </Pressable>

      {unavailable ? (
        <View style={styles.status}>
          {product.licensePending ? (
            <Pill label="Licence pending" tone="warning" />
          ) : (
            <Pill label="Out of stock" tone="danger" />
          )}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${product.name}`}
          onPress={onAdd}
          style={[styles.add, { backgroundColor: t.primary }]}>
          <Text style={[styles.addText, { color: t.onPrimary }]}>+</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: 163, height: 232, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  openArea: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  photo: { position: 'absolute', top: -1, left: -1, width: 164, height: 110 },
  name: { position: 'absolute', top: 121, left: 11, right: 8, fontFamily: Font.semi, fontSize: 14, lineHeight: 18 },
  price: { position: 'absolute', top: 145, left: 11, right: 8, fontFamily: Font.regular, fontSize: 13, lineHeight: 17 },
  status: { position: 'absolute', top: 183, left: 11 },
  add: {
    position: 'absolute',
    top: 183,
    left: 119,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { fontFamily: Font.semi, fontSize: 18, lineHeight: 22 },
});
