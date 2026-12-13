// Product tile for the two-column shop grid: name, photo, then price and an add button.
// A product that is already in the cart gets a green outline and its count.
import { Pressable, StyleSheet, View } from 'react-native';

import { iconOf } from '@/components/department-icons';
import { Icon } from '@/components/ui/icon';
import { Pill, ProductImage, Txt, useTokens } from '@/components/ui/kit';
import type { Product } from '@/data/mock';
import { rs } from '@/lib/format';
import { useLanguage } from '@/lib/language';
import { useOperations } from '@/lib/operations';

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
  const { t: tl } = useLanguage();
  const { priceOf, isOnSale } = useOperations();
  const unavailable = !isOnSale(product.id);

  // The card is a plain view. Opening the product and adding to cart are separate buttons,
  // so no button sits inside another button.
  return (
    <View
      style={[styles.card, { backgroundColor: t.backgroundElement, borderColor: inCart > 0 ? t.primaryText : t.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={product.name}
        onPress={onOpen}
        style={({ pressed }) => [styles.open, { opacity: pressed ? 0.7 : 1 }]}>
        <Txt variant="label" numberOfLines={1}>
          {product.name}
        </Txt>
        <ProductImage source={product.image} icon={iconOf(product.category)} height={104} radius={14} />
      </Pressable>

      {unavailable ? (
        <Pill
          label={product.licensePending ? 'Licence pending' : 'Out of stock'}
          tone={product.licensePending ? 'warning' : 'danger'}
        />
      ) : (
        <View style={styles.foot}>
          <View style={styles.price}>
            <Txt variant="label" numberOfLines={1} style={styles.amount}>
              {rs(priceOf(product.id))}
            </Txt>
            <Txt variant="caption" tone={inCart > 0 ? 'primary' : 'muted'} numberOfLines={1}>
              {inCart > 0 ? tl('{count} in cart', { count: inCart }) : product.unit}
            </Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name}`}
            hitSlop={6}
            onPress={onAdd}
            style={({ pressed }) => [styles.add, { backgroundColor: t.primary, opacity: pressed ? 0.8 : 1 }]}>
            <Icon name="add" size={20} color={t.onPrimary} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1, padding: 10, gap: 10 },
  open: { gap: 8 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  price: { flex: 1 },
  amount: { fontSize: 16 },
  add: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
