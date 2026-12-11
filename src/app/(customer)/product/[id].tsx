import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBar, Banner, BottomBar, Button, Pill, ProductImage, Screen, Stepper, Txt } from '@/components/ui/kit';
import { findProduct } from '@/data/mock';
import { useCart } from '@/lib/cart';
import { rs } from '@/lib/format';

export default function ProductScreen() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const product = findProduct(id);
  const { add } = useCart();
  const [qty, setQty] = useState(1);

  if (!product) {
    return (
      <Screen>
        <AppBar title="Product" />
        <Txt variant="body">This product is no longer sold.</Txt>
      </Screen>
    );
  }

  const unavailable = product.licensePending || product.stock <= 0;

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <AppBar title="Product" />
        <View>
          <ProductImage source={product.image} height={300} radius={16} />
          {product.licensePending ? (
            <View style={styles.badge}>
              <Pill label="Licence pending" tone="warning" />
            </View>
          ) : null}
        </View>

        <Txt variant="h1">{product.name}</Txt>
        <Txt variant="small" tone="muted">
          / {product.unit}
        </Txt>
        <Txt variant="h2" tone="primary">
          {rs(product.price)}
        </Txt>
        <Txt variant="small" tone="muted">
          {product.description}
        </Txt>

        {product.licensePending ? (
          <Banner title="Not available yet">
            Dairy needs a licence before we can deliver it. It becomes available once the licence is approved.
          </Banner>
        ) : null}

        {product.stock <= 0 && !product.licensePending ? (
          <Banner title="Out of stock" tone="warning">
            We will add it back when the next stock arrives.
          </Banner>
        ) : null}

        {unavailable ? null : (
          <View style={styles.qtyRow}>
            <Txt variant="label">Quantity</Txt>
            <Stepper value={qty} min={1} max={product.stock} onChange={setQty} />
          </View>
        )}
      </Screen>

      <BottomBar>
        <Button
          label={unavailable ? 'Not available yet' : `Add to cart · ${rs(product.price * qty)}`}
          disabled={unavailable}
          onPress={() => {
            add(product.id, qty);
            router.back();
          }}
        />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  badge: { position: 'absolute', top: 12, left: 12 },
  qtyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
